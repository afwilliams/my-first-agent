# RAG Local Paso A Paso

## Que Es RAG

RAG significa **Retrieval-Augmented Generation**, que en español seria algo como **generacion aumentada con recuperacion**.

La idea es simple:

```text
Antes de pedirle al modelo que responda, buscamos informacion relevante en documentos y se la pasamos como contexto.
```

Un modelo local como `qwen2.5:3b` puede responder muchas cosas, pero no conoce tus archivos, tus notas, tus documentos privados ni informacion nueva que no este dentro de su entrenamiento.

RAG resuelve eso haciendo que el modelo responda usando informacion que tu le das en el momento.

## Flujo General

El flujo que queremos entender es este:

```text
1. Lee un archivo de texto o Markdown.
2. Divide el texto en fragmentos.
3. Crea embeddings locales con Ollama.
4. Guarda esos embeddings en un vector store en memoria.
5. Recibe una pregunta.
6. Recupera fragmentos relevantes.
7. Le pasa esos fragmentos al modelo.
8. Responde usando ese contexto.
```

Visualmente:

```text
Documento -> Fragmentos -> Embeddings -> Vector Store

Pregunta -> Busqueda -> Contexto relevante -> Modelo -> Respuesta
```

## 1. Leer Un Archivo De Texto O Markdown

El primer paso es cargar informacion desde un archivo.

Por ejemplo, puedes tener un archivo:

```text
docs/langgraph.md
```

Con contenido como:

```text
LangGraph permite crear agentes usando grafos. Los nodos representan pasos de ejecucion y las aristas representan transiciones entre pasos.
```

En este punto no hay inteligencia artificial todavia. Solo estamos leyendo texto desde disco.

Ejemplo mental:

```text
Archivo completo -> string grande de texto
```

## 2. Dividir El Texto En Fragmentos

Los modelos no deberian recibir documentos enormes completos todo el tiempo.

Por eso dividimos el documento en fragmentos mas pequenos, tambien llamados **chunks**.

Ejemplo:

```text
Documento completo:
"LangGraph permite crear agentes usando grafos. Tiene nodos, edges, estado, tools y checkpointers..."
```

Se divide en algo asi:

```text
Chunk 1: "LangGraph permite crear agentes usando grafos..."
Chunk 2: "Los nodos representan pasos de ejecucion..."
Chunk 3: "Los checkpointers guardan el estado del grafo..."
```

Esto ayuda porque cuando haces una pregunta, no necesitas pasar todo el documento al modelo. Solo necesitas pasar los fragmentos mas relevantes.

Analogía:

```text
En vez de darle un libro entero al modelo, le damos solo las paginas que necesita.
```

## 3. Crear Embeddings Locales Con Ollama

Un **embedding** es una representacion numerica de un texto.

Es decir, convertimos texto en una lista de numeros.

Ejemplo conceptual:

```text
"LangGraph usa grafos" -> [0.12, -0.45, 0.88, ...]
```

No importa tanto entender cada numero. Lo importante es que textos con significado parecido terminan teniendo vectores parecidos.

Por ejemplo:

```text
"Que es un checkpointer?"
```

deberia estar cerca de:

```text
"Los checkpointers guardan el estado del grafo"
```

Aunque no tengan exactamente las mismas palabras.

Para hacerlo localmente podemos usar Ollama con un modelo de embeddings, por ejemplo:

```bash
ollama pull nomic-embed-text
```

Aqui hay dos tipos de modelos:

```text
Modelo de chat: genera respuestas, por ejemplo qwen2.5:3b.
Modelo de embeddings: convierte texto en vectores, por ejemplo nomic-embed-text.
```

## 4. Guardar Embeddings En Un Vector Store En Memoria

Un **vector store** es una base de datos especializada para guardar vectores y buscar por similitud.

En el primer ejemplo usaremos uno en memoria.

Eso significa:

```text
Se crea al ejecutar el programa.
Se pierde cuando el programa termina.
Sirve para aprender.
```

Cada fragmento queda guardado junto con su embedding.

Ejemplo conceptual:

```text
Chunk 1 -> embedding 1
Chunk 2 -> embedding 2
Chunk 3 -> embedding 3
```

Luego el vector store puede responder:

```text
Estos son los 3 fragmentos mas parecidos a la pregunta del usuario.
```

Mas adelante, en una aplicacion real, podrias usar vector stores persistentes como:

```text
Chroma
Qdrant
Pinecone
Weaviate
PGVector
LanceDB
```

Pero para aprender, memoria es suficiente.

## 5. Recibir Una Pregunta

Despues de preparar los documentos, el usuario hace una pregunta.

Ejemplo:

```text
Que es un checkpointer en LangGraph?
```

Esa pregunta tambien se convierte en embedding.

Ejemplo conceptual:

```text
Pregunta -> embedding de la pregunta
```

Ahora podemos comparar ese embedding contra los embeddings de los chunks guardados.

## 6. Recuperar Fragmentos Relevantes

El vector store busca los fragmentos mas parecidos a la pregunta.

Ejemplo:

Pregunta:

```text
Que es un checkpointer en LangGraph?
```

Fragmentos recuperados:

```text
Chunk 3: "Los checkpointers guardan el estado del grafo..."
Chunk 7: "Un thread_id identifica una conversacion..."
Chunk 9: "MemorySaver guarda estado en memoria..."
```

Este paso se llama **retrieval** o recuperacion.

Aqui todavia no estamos generando la respuesta final. Solo estamos buscando informacion util.

## 7. Pasar Fragmentos Al Modelo

Ahora tomamos los fragmentos recuperados y los metemos en el prompt del modelo.

Ejemplo:

```text
Usa el siguiente contexto para responder la pregunta.

Contexto:
- Los checkpointers guardan el estado del grafo.
- Un thread_id identifica una conversacion.
- MemorySaver guarda estado en memoria.

Pregunta:
Que es un checkpointer en LangGraph?
```

El modelo ya no responde solo con lo que sabe internamente. Ahora responde usando el contexto que le pasamos.

Esto es la parte de **generation**.

## 8. Responder Usando Ese Contexto

Finalmente, el modelo genera una respuesta.

Ejemplo:

```text
Un checkpointer en LangGraph es el mecanismo que guarda el estado del grafo. Sirve para continuar una conversacion o una ejecucion usando el mismo thread_id.
```

La respuesta es mejor porque esta basada en tus documentos.

## Diferencia Entre Memoria De Chat Y RAG

Es importante no confundir estas dos cosas.

### Memoria De Chat

La memoria de chat guarda lo que paso en la conversacion.

Ejemplo:

```text
Usuario: Me llamo Andres.
Agente: Entendido, Andres.
Usuario: Como me llamo?
Agente: Te llamas Andres.
```

Esto lo puedes manejar con:

```text
messages
MemorySaver
SqliteSaver
checkpointers
```

### RAG

RAG busca informacion en documentos.

Ejemplo:

```text
Usuario: Que dice mi documento sobre checkpointers?
Agente: Segun el documento, los checkpointers guardan el estado del grafo...
```

Esto se maneja con:

```text
documentos
chunks
embeddings
vector store
retriever
```

Regla mental:

```text
Memoria de chat = recordar la conversacion.
RAG = buscar conocimiento en documentos.
```

## Que Hace LangChain Y Que Hace LangGraph

Para RAG, LangChain suele encargarse de:

```text
leer documentos
dividir texto
crear embeddings
crear retrievers
consultar vector stores
llamar modelos
```

LangGraph se usa cuando quieres controlar el flujo:

```text
decidir si buscar o no buscar
hacer varias busquedas
reescribir preguntas
validar respuestas
usar herramientas
guardar estado
crear ciclos
```

Un RAG simple puede ser solo LangChain.

Un RAG mas avanzado puede ser LangGraph.

## Flujo Mental Completo

Preparacion:

```text
Archivo Markdown
  -> dividir en chunks
  -> crear embeddings
  -> guardar en vector store
```

Pregunta:

```text
Pregunta del usuario
  -> embedding de la pregunta
  -> buscar chunks similares
  -> construir prompt con contexto
  -> modelo genera respuesta
```

## Analogía Simple

RAG es como hacer un examen con apuntes.

Sin RAG:

```text
El modelo responde de memoria.
```

Con RAG:

```text
Primero busca en tus apuntes, luego responde usando esos apuntes.
```

Por eso RAG es util cuando quieres que un modelo responda sobre informacion privada, actualizada o especifica de tu proyecto.

## Resumen Corto

RAG hace esto:

```text
Busca informacion relevante antes de responder.
```

Sus piezas principales son:

```text
Documentos
Chunks
Embeddings
Vector store
Retriever
Modelo de lenguaje
Respuesta final
```

Y el flujo completo es:

```text
Documento -> Chunks -> Embeddings -> Vector Store
Pregunta -> Retriever -> Contexto -> Modelo -> Respuesta
```
