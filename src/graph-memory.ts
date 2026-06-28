import { AIMessage } from "@langchain/core/messages";
import { END, MemorySaver, START, StateGraph } from "@langchain/langgraph";
import { modelWithTools } from "./model.js";
import { AgentState } from "./state.js";
import { toolNode } from "./tools.js";

const checkpointer = new MemorySaver();

async function callModel(state: typeof AgentState.State) {
  const response = await modelWithTools.invoke(state.messages);

  return {
    messages: [response],
  };
}

function shouldContinue(state: typeof AgentState.State) {
  const lastMessage = state.messages[state.messages.length - 1];

  if (lastMessage instanceof AIMessage && lastMessage.tool_calls?.length) {
    return "tools";
  }

  return END;
}

export const graphWithMemory = new StateGraph(AgentState)
  .addNode("agent", callModel)
  .addNode("tools", toolNode)
  .addEdge(START, "agent")
  .addConditionalEdges("agent", shouldContinue)
  .addEdge("tools", "agent")
  .compile({ checkpointer });
