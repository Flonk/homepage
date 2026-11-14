import type { Space } from '../../../../../lib/gamut';
import { program, type GL } from '../../../../../lib/gl';
import { mesh, wire, MESH_STRIDE, WIRE_STRIDE, type Vec3 } from './geometry';
import { DOT_FS, DOT_VS, EDGE_FS, EDGE_VS, SOLID_FS, SOLID_VS } from './shaders';

export type RGBA = [number, number, number, number];

export type Outline = { space: Space; seen: RGBA; hidden: RGBA; ghost: boolean };

type Frame = {
	rotation: Float32Array;
	scale: [number, number];
	filled: Space;
	outlines: Outline[];
	edgeWidth: number;
	dot: { at: Vec3; core: number; hollow: boolean; alpha: number } | null;
};

type Piece = { verts: WebGLBuffer; index: WebGLBuffer; count: number; wire: WebGLBuffer; wireCount: number };

const F = 4;

export function createRenderer(gl: GL, display: Space, spaces: Space[]) {
	const solid = program(gl, SOLID_VS, SOLID_FS);
	const solidA = { pos: gl.getAttribLocation(solid, 'aPos'), color: gl.getAttribLocation(solid, 'aColor') };
	const solidU = { rot: gl.getUniformLocation(solid, 'uRot'), scale: gl.getUniformLocation(solid, 'uScale') };

	const edge = program(gl, EDGE_VS, EDGE_FS);
	const edgeA = {
		p0: gl.getAttribLocation(edge, 'aP0'),
		p1: gl.getAttribLocation(edge, 'aP1'),
		end: gl.getAttribLocation(edge, 'aEnd'),
		side: gl.getAttribLocation(edge, 'aSide'),
	};
	const edgeU = {
		rot: gl.getUniformLocation(edge, 'uRot'),
		scale: gl.getUniformLocation(edge, 'uScale'),
		half: gl.getUniformLocation(edge, 'uHalf'),
		width: gl.getUniformLocation(edge, 'uWidth'),
		colour: gl.getUniformLocation(edge, 'uColor'),
	};

	const dot = program(gl, DOT_VS, DOT_FS);
	const dotA = gl.getAttribLocation(dot, 'aCorner');
	const dotU = {
		rot: gl.getUniformLocation(dot, 'uRot'),
		scale: gl.getUniformLocation(dot, 'uScale'),
		dot: gl.getUniformLocation(dot, 'uDot'),
		half: gl.getUniformLocation(dot, 'uHalf'),
		radius: gl.getUniformLocation(dot, 'uRadius'),
		core: gl.getUniformLocation(dot, 'uCore'),
		rim: gl.getUniformLocation(dot, 'uRim'),
		fill: gl.getUniformLocation(dot, 'uFill'),
		alpha: gl.getUniformLocation(dot, 'uAlpha'),
	};

	const buffer = (target: number, data: BufferSource) => {
		const b = gl.createBuffer()!;
		gl.bindBuffer(target, b);
		gl.bufferData(target, data, gl.STATIC_DRAW);
		return b;
	};

	const quad = buffer(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));

	const pieces = new Map<Space, Piece>(
		spaces.map((s) => {
			const { verts, index } = mesh(s, display);
			const lines = wire(s);
			return [
				s,
				{
					verts: buffer(gl.ARRAY_BUFFER, verts),
					index: buffer(gl.ELEMENT_ARRAY_BUFFER, index),
					count: index.length,
					wire: buffer(gl.ARRAY_BUFFER, lines),
					wireCount: lines.length / WIRE_STRIDE,
				},
			];
		}),
	);

	gl.clearColor(0, 0, 0, 0);

	const drawSolid = (piece: Piece, f: Frame) => {
		gl.enable(gl.DEPTH_TEST);
		gl.depthFunc(gl.LESS);
		gl.disable(gl.BLEND);
		gl.useProgram(solid);
		gl.uniformMatrix3fv(solidU.rot, false, f.rotation);
		gl.uniform2f(solidU.scale, ...f.scale);
		gl.bindBuffer(gl.ARRAY_BUFFER, piece.verts);
		gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, piece.index);
		gl.enableVertexAttribArray(solidA.pos);
		gl.vertexAttribPointer(solidA.pos, 3, gl.FLOAT, false, MESH_STRIDE * F, 0);
		gl.enableVertexAttribArray(solidA.color);
		gl.vertexAttribPointer(solidA.color, 3, gl.FLOAT, false, MESH_STRIDE * F, 3 * F);
		gl.drawElements(gl.TRIANGLES, piece.count, gl.UNSIGNED_SHORT, 0);
		gl.disableVertexAttribArray(solidA.pos);
		gl.disableVertexAttribArray(solidA.color);
	};

	const drawOutlines = (f: Frame, half: [number, number]) => {
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.useProgram(edge);
		gl.uniformMatrix3fv(edgeU.rot, false, f.rotation);
		gl.uniform2f(edgeU.scale, ...f.scale);
		gl.uniform2f(edgeU.half, ...half);
		gl.uniform1f(edgeU.width, f.edgeWidth);
		gl.depthMask(false);
		const attrs: [number, number, number][] = [
			[edgeA.p0, 3, 0],
			[edgeA.p1, 3, 3],
			[edgeA.end, 1, 6],
			[edgeA.side, 1, 7],
		];
		for (const o of f.outlines) {
			const piece = pieces.get(o.space)!;
			gl.bindBuffer(gl.ARRAY_BUFFER, piece.wire);
			for (const [loc, size, at] of attrs) {
				gl.enableVertexAttribArray(loc);
				gl.vertexAttribPointer(loc, size, gl.FLOAT, false, WIRE_STRIDE * F, at * F);
			}
			if (o.ghost) {
				gl.disable(gl.DEPTH_TEST);
				gl.uniform4f(edgeU.colour, ...o.hidden);
				gl.drawArrays(gl.TRIANGLES, 0, piece.wireCount);
				gl.enable(gl.DEPTH_TEST);
				continue;
			}
			gl.depthFunc(gl.GREATER);
			gl.uniform4f(edgeU.colour, ...o.hidden);
			gl.drawArrays(gl.TRIANGLES, 0, piece.wireCount);
			gl.depthFunc(gl.LESS);
			gl.uniform4f(edgeU.colour, ...o.seen);
			gl.drawArrays(gl.TRIANGLES, 0, piece.wireCount);
		}
		for (const [loc] of attrs) gl.disableVertexAttribArray(loc);
		gl.depthMask(true);
	};

	const drawDot = (f: Frame, half: [number, number]) => {
		if (!f.dot) return;
		const { at, core, hollow, alpha } = f.dot;
		gl.disable(gl.DEPTH_TEST);
		gl.enable(gl.BLEND);
		gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
		gl.useProgram(dot);
		gl.uniformMatrix3fv(dotU.rot, false, f.rotation);
		gl.uniform2f(dotU.scale, ...f.scale);
		gl.uniform3f(dotU.dot, ...at);
		gl.uniform2f(dotU.half, ...half);
		gl.uniform1f(dotU.radius, core + 1);
		gl.uniform1f(dotU.core, core);
		gl.uniform1f(dotU.rim, hollow ? Math.max(1.5, core * 0.36) : 0);
		if (hollow) gl.uniform3f(dotU.fill, 0.965, 0.945, 0.902);
		else gl.uniform3f(dotU.fill, 0, 0, 0);
		gl.uniform1f(dotU.alpha, alpha);
		gl.bindBuffer(gl.ARRAY_BUFFER, quad);
		gl.enableVertexAttribArray(dotA);
		gl.vertexAttribPointer(dotA, 2, gl.FLOAT, false, 0, 0);
		gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
		gl.disableVertexAttribArray(dotA);
	};

	return {
		draw(f: Frame) {
			const { width, height } = gl.canvas;
			const half: [number, number] = [width / 2, height / 2];
			gl.viewport(0, 0, width, height);
			gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
			drawSolid(pieces.get(f.filled)!, f);
			drawOutlines(f, half);
			drawDot(f, half);
		},
	};
}
