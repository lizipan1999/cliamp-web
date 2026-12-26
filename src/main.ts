import "./style.css";
import { CliampApp } from "./app";

const root = document.querySelector<HTMLDivElement>("#app");
if (!root) {
  throw new Error("Missing #app");
}

const app = new CliampApp(root);
app.mount();
