import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import { OllamaEmbeddings, ChatOllama } from "@langchain/ollama";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { readFile } from "node:fs/promises";
import { PDFParse } from "pdf-parse";

type VectorDocument = {
  content: string;
  embedding: number[];
};

const question = process.argv.slice(2).join(" ");

if (!question) {
  console.error('Uso: npm run rag:pdf "tu pregunta aquí"');
  process.exit(1);
}

const pdfPath = "docs/langchain-paper.pdf";

console.log(`Pregunta: ${question}`);
console.log(`PDF: ${pdfPath}`);
console.log("Leyendo PDF...");

const pdfBuffer = await readFile(pdfPath);
const parser = new PDFParse({ data: new Uint8Array(pdfBuffer) });
const pdfResult = await parser.getText();
await parser.destroy();

console.log(`PDF leído. Caracteres extraídos: ${pdfResult.text.length}`);
console.log("Dividiendo texto en chunks...");

const splitter = new RecursiveCharacterTextSplitter({
  chunkSize: 1000,
  chunkOverlap: 200,
});

const chunks = await splitter.splitText(pdfResult.text);

console.log(`Chunks creados: ${chunks.length}`);
console.log("Creando embeddings de los chunks con Ollama...");

const embeddings = new OllamaEmbeddings({
  model: "nomic-embed-text",
});

const chunkEmbeddings = await embeddings.embedDocuments(chunks);

console.log(`Embeddings creados: ${chunkEmbeddings.length}`);

const vectorStore: VectorDocument[] = chunks.map((content, index) => ({
  content,
  embedding: chunkEmbeddings[index],
}));

console.log("Creando embedding de la pregunta...");

const questionEmbedding = await embeddings.embedQuery(question);

console.log("Buscando fragmentos relevantes...");

const relevantDocuments = vectorStore
  .map((document) => ({
    content: document.content,
    score: cosineSimilarity(questionEmbedding, document.embedding),
  }))
  .sort((a, b) => b.score - a.score)
  .slice(0, 4);

console.log("Fragmentos relevantes encontrados:");
relevantDocuments.forEach((document, index) => {
  console.log(`${index + 1}. score: ${document.score.toFixed(4)}`);
});

const context = relevantDocuments
  .map((document, index) => `Fragmento ${index + 1}:\n${document.content}`)
  .join("\n\n---\n\n");

const model = new ChatOllama({
  model: "qwen2.5:3b",
  temperature: 0.2,
});

console.log("Generando respuesta con qwen2.5:3b...");

const response = await model.invoke([
  new SystemMessage(
    "Responde en español usando solo el contexto proporcionado. Si el contexto no contiene la respuesta, di que no aparece en el documento."
  ),
  new HumanMessage(`Contexto:\n${context}\n\nPregunta:\n${question}`),
]);

console.log("\nRespuesta:\n");
console.log(response.content);

console.log("\nFragmentos usados:\n");
relevantDocuments.forEach((document, index) => {
  console.log(`Fragmento ${index + 1} - score ${document.score.toFixed(4)}:`);
  console.log(document.content.slice(0, 500).replaceAll("\n", " "));
  console.log();
});

function cosineSimilarity(a: number[], b: number[]) {
  const dotProduct = a.reduce((sum, value, index) => sum + value * b[index], 0);
  const magnitudeA = Math.sqrt(a.reduce((sum, value) => sum + value ** 2, 0));
  const magnitudeB = Math.sqrt(b.reduce((sum, value) => sum + value ** 2, 0));

  if (magnitudeA === 0 || magnitudeB === 0) {
    return 0;
  }

  return dotProduct / (magnitudeA * magnitudeB);
}
