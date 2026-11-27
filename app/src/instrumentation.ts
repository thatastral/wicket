export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.WICKET_WORKER !== "off") {
    const { startWorker } = await import("./lib/server/worker");
    startWorker();
  }
}
