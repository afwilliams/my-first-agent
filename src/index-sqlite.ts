import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { graphWithSqlite } from "./graph-sqlite.js";

const rl = createInterface({ input, output });

const config = {
  configurable: {
    thread_id: "chat-principal",
  },
};

let isFirstMessage = true;

while (true) {
  let userInput: string;

  try {
    userInput = await rl.question("Tú: ");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ERR_USE_AFTER_CLOSE") {
      break;
    }

    throw error;
  }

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

  const result = await graphWithSqlite.invoke(
    {
      messages: inputMessages,
    },
    config
  );

  const lastMessage = result.messages[result.messages.length - 1];

  if (lastMessage instanceof AIMessage) {
    console.log(`Agente: ${lastMessage.content}`);
  }

  isFirstMessage = false;
}
