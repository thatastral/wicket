// Prints `export <NAME>_GATEWAY_URL=...` for every Sprites connector this Sprite can use.
// start.sh evals it, so connecting a service in the Fly dashboard is all the setup it needs.
const wanted = { gemini: "GEMINI", assemblyai: "ASSEMBLYAI", supabase: "SUPABASE", agentmail: "AGENTMAIL", elevenlabs: "ELEVENLABS" };
try {
  const res = await fetch("https://api.sprites.dev/v1/gateway/list", { signal: AbortSignal.timeout(10_000) });
  const { connections = [] } = await res.json();
  for (const c of connections) {
    const name = wanted[c.provider];
    const url = c.gateway_base_url ?? c.gateway_url ?? c.base_url;
    if (name && url && !process.env[`${name}_GATEWAY_URL`]) console.log(`export ${name}_GATEWAY_URL='${url}'`);
  }
} catch (err) {
  console.error(`[wicket] couldn't read the Sprites gateway list: ${err}`);
}
