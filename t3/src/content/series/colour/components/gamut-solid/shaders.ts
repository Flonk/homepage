export const SOLID_VS = `
	attribute vec3 aPos;
	attribute vec3 aColor;
	uniform mat3 uRot;
	uniform vec2 uScale;
	varying vec3 vColor;
	void main() {
		vColor = aColor;
		vec3 v = uRot * aPos;
		gl_Position = vec4(v.x * uScale.x, v.y * uScale.y, -v.z * 0.8, 1.0);
	}
`;

export const SOLID_FS = `
	precision mediump float;
	varying vec3 vColor;
	void main() { gl_FragColor = vec4(vColor, 1.0); }
`;

export const DOT_VS = `
	attribute vec2 aCorner;
	uniform mat3 uRot;
	uniform vec2 uScale;
	uniform vec3 uDot;
	uniform vec2 uHalf;
	uniform float uRadius;
	varying vec2 vOffset;
	void main() {
		vec3 v = uRot * uDot;
		vec2 s = vec2(v.x * uScale.x, v.y * uScale.y) * uHalf + aCorner * uRadius;
		vOffset = aCorner * uRadius;
		gl_Position = vec4(s / uHalf, -v.z * 0.8, 1.0);
	}
`;

export const DOT_FS = `
	precision highp float;
	varying vec2 vOffset;
	uniform float uCore;
	uniform float uRim;
	uniform vec3 uFill;
	uniform float uAlpha;
	void main() {
		float d = length(vOffset);
		float outer = 1.0 - smoothstep(uCore - 0.75, uCore + 0.75, d);
		float inner = 1.0 - smoothstep(uCore - uRim - 0.75, uCore - uRim + 0.75, d);
		float a = uAlpha * outer;
		gl_FragColor = vec4(mix(vec3(0.0), uFill, inner) * a, a);
	}
`;

export const EDGE_VS = `
	attribute vec3 aP0;
	attribute vec3 aP1;
	attribute float aEnd;
	attribute float aSide;
	uniform mat3 uRot;
	uniform vec2 uScale;
	uniform vec2 uHalf;
	uniform float uWidth;
	void main() {
		vec3 v0 = uRot * aP0;
		vec3 v1 = uRot * aP1;
		vec2 s0 = vec2(v0.x * uScale.x, v0.y * uScale.y) * uHalf;
		vec2 s1 = vec2(v1.x * uScale.x, v1.y * uScale.y) * uHalf;
		vec2 along = s1 - s0;
		vec2 dir = length(along) > 1e-4 ? normalize(along) : vec2(1.0, 0.0);
		vec2 s = mix(s0, s1, aEnd) + vec2(-dir.y, dir.x) * (aSide * uWidth * 0.5);
		float z = mix(-v0.z, -v1.z, aEnd) * 0.8 - 0.004;
		gl_Position = vec4(s / uHalf, z, 1.0);
	}
`;

export const EDGE_FS = `
	precision highp float;
	uniform vec4 uColor;
	void main() { gl_FragColor = vec4(uColor.rgb * uColor.a, uColor.a); }
`;
