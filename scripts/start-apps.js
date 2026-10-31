import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const jobs = [
  ["backend", path.join(root, "backend"), process.execPath, [path.join(root, "backend/src/server.js")]],
  ["frontend", path.join(root, "frontend-react"), process.execPath, [path.join(root, "frontend-react/node_modules/react-scripts/scripts/start.js")]],
];
const children = jobs.map(([name, cwd, command, args]) => {
  const child = spawn(command, args, { cwd, env: { ...process.env, PORT: name === "frontend" ? "3000" : (process.env.PORT || "5000") }, stdio: "inherit" });
  child.on("exit", (code) => {
    if (code && code !== 0) console.error(`${name} stopped with exit code ${code}`);
  });
  return child;
});
function stop() { for (const child of children) child.kill(); }
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
