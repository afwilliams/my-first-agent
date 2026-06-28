import { AIMessage, BaseMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { graph } from "./graph.js";

const rl = createInterface({ input, output });

let messages: BaseMessage[] = [
  new SystemMessage("Eres un asistente útil. Responde siempre en español, de forma clara y breve."),
];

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

  messages.push(new HumanMessage(userInput));

  const result = await graph.invoke({ messages });
  const lastMessage = result.messages[result.messages.length - 1];

  if (lastMessage instanceof AIMessage) {
    console.log(`Agente: ${lastMessage.content}`);
    messages = result.messages;
  }
}
