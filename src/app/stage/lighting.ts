/** One key light from the upper left, a soft fill, and a highlight on tilted faces. */
export const LIGHTING = /* glsl */ `
  vec3 lit(vec3 base, vec3 n, vec3 v) {
    if (dot(n, v) < 0.0) n = -n;
    vec3 key = normalize(vec3(-0.45, 0.7, 0.75));
    float diffuse = max(dot(n, key), 0.0);
    float shine = pow(max(dot(n, normalize(key + v)), 0.0), 60.0);
    return base * (0.38 + 0.8 * diffuse) + vec3(0.35 * shine);
  }
`;
