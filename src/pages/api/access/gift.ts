export const prerender = false;

export function ALL() {
  return Response.json({ message: "Alle 54 Argumente sind frei zugänglich." }, { status: 410 });
}
