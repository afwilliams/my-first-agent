import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { graphWithSqlite } from "./graph-sqlite.js";

const rl = createInterface({ input, output });

const config = {
  configurable: {
    thread_id: "chat-stream",
  },
};

let isFirstMessage = true;

while (true) {
  const userInput = await rl.question("Tú: ");

  if (userInput.toLowerCase() === "salir") {
    rl.close();
    break;
  }

  const inputMessages = isFirstMessage
    ? [
        new SystemMessage("Eres un asistente útil. Responde siempre en español, de forma clara y breve."),
        new HumanMessage(userInput),
      ]
    : [new HumanMessage(userInput)];

  console.log("Agente:");

  const eventStream = await graphWithSqlite.streamEvents(
    {
      messages: inputMessages,
    },
    {
      ...config,
      version: "v2",
    }
  );

  for await (const event of eventStream) {
    if (event.event === "on_chat_model_stream") {
      const chunk = event.data.chunk;
      const content = chunk.content;

      if (typeof content === "string") {
        process.stdout.write(content);
      }
    }
  }

  process.stdout.write("\n");

  isFirstMessage = false;
}