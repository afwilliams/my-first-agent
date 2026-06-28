import { AIMessage } from "@langchain/core/messages";
import { END, START, StateGraph, interrupt } from "@langchain/langgraph";
import { SqliteSaver } from "@langchain/langgraph-checkpoint-sqlite";
import { modelWithTools } from "./model.js";
import { AgentState } from "./state.js";
import { toolNode } from "./tools.js";

const checkpointer = SqliteSaver.fromConnString("checkpoints-interrupt.sqlite");

async function callModel(state: typeof AgentState.State) {
  const response = await modelWithTools.invoke(state.messages);

  return {
    messages: [response],
  };
}

async function shouldContinue(state: typeof AgentState.State) {
  const lastMessage = state.messages[state.messages.length - 1];

  if (lastMessage instanceof AIMessage && lastMessage.tool_calls?.length) {
    const toolCall = lastMessage.tool_calls[0];
    const humanResponse = interrupt({
      type: "tool_confirmation",
      toolName: toolCall.name,
      toolArgs: toolCall.args,
    }) as { approved: boolean };

    if (humanResponse.approved) {
      return "tools";
    }
    return END;
  }

  return END;
}

export const graphWithInterrupt = new StateGraph(AgentState)
  .addNode("agent", callModel)
  .addNode("tools", toolNode)
  .addEdge(START, "agent")
  .addConditionalEdges("agent", shouldContinue)
  .addEdge("tools", "agent")
  .compile({ checkpointer });