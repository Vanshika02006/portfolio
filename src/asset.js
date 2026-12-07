/** a file from /public, resolved against the deploy base (GitHub Pages serves the site from /portfolio/) */
export const asset = (p) => import.meta.env.BASE_URL + p.replace(/^\//, '')
