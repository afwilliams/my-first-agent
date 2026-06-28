import { ChatOllama } from "@langchain/ollama";
import { tools } from "./tools.js";

const model = new ChatOllama({
  model: "qwen2.5:3b",
  temperature: 0.2,
});

export const modelWithTools = model.bindTools(tools);
