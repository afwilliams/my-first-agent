import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { Command } from "@langchain/langgraph";
import { stdin as input, stdout as output } from "node:process";
import { createInterface } from "node:readline/promises";
import { graphWithInterrupt } from "./graph-interrupt.js";

const rl = createInterface({ input, output });

const config = {
  configurable: {
    thread_id: "chat-interrupt",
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

  let result = await graphWithInterrupt.invoke(
    { messages: inputMessages },
    config
  );

  let lastMessage = result.messages[result.messages.length - 1];

  while (true) {
    if (lastMessage instanceof AIMessage && lastMessage.tool_calls?.length) {
      const toolCall = lastMessage.tool_calls[0];
      console.log(`\n⚠️  El agente quiere usar la herramienta: ${toolCall.name}`);
      console.log(`   Argumentos: ${JSON.stringify(toolCall.args)}`);
      
      const confirm = await rl.question("¿Confirmar ejecución? (sí/no): ");
      
      const approved = confirm.toLowerCase().startsWith("s");
      
      result = await graphWithInterrupt.invoke(
        new Command({
          resume: { approved },
        }),
        config
      );
      
      if (!approved) {
        console.log("\nAgente: Operación cancelada por el usuario.\n");
        break;
      }
      
      lastMessage = result.messages[result.messages.length - 1];
      continue;
    }

    if (lastMessage instanceof AIMessage) {
      console.log(`\nAgente: ${lastMessage.content}\n`);
    } else {
      console.log(`\nAgente: ${lastMessage}\n`);
    }
    break;
  }

  isFirstMessage = false;
}