import { tool } from "@langchain/core/tools";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { z } from "zod";

export const calculatorTool = tool(
  async ({ expression }) => {
    if (!/^[\d\s+\-*/().,%]+$/.test(expression)) {
      throw new Error("La calculadora solo acepta expresiones matemáticas simples.");
    }

    const normalizedExpression = expression.replaceAll("%", "/100");
    const result = Function(`"use strict"; return (${normalizedExpression})`)();

    return String(result);
  },
  {
    name: "calculator",
    description: "Resuelve expresiones matemáticas simples. Úsala para operaciones aritméticas exactas.",
    schema: z.object({
      expression: z.string().describe("Expresión matemática, por ejemplo: 25 * 18"),
    }),
  }
);

export const tools = [calculatorTool];
export const toolNode = new ToolNode(tools);
