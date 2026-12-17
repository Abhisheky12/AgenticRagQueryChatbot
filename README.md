# Agentic RAG Query Chatbot

An agentic customer-support chatbot for Coder's Gyan. It uses Groq-hosted language models to handle general conversation, route questions to a marketing or learning-support team, and retrieve course knowledge stored in Pinecone.

## Features

- Front-desk conversational support
- Automatic routing to marketing or learning support
- Marketing offer lookup
- PDF document ingestion and text chunking
- Pinecone-backed retrieval-augmented answers
- Conversation memory through LangGraph
- Interactive terminal interface

## Tech Stack

- Node.js with ES modules
- LangChain
- LangGraph
- Groq
- Pinecone
- PDFLoader
- Zod
- dotenv

## Project Structure

| File | Purpose |
| --- | --- |
| `graph.js` | Interactive chatbot entry point and LangGraph workflow |
| `model.js` | Groq chat model configuration |
| `prepare.js` | PDF loading, chunking, and Pinecone indexing |
| `rag.js` | Indexes `CoderGyanDetail.pdf` |
| `tool.js` | Marketing offers and Pinecone retrieval tools |
| `state.js` | LangGraph chat state definition |
| `env_example.js` | Example environment variable names |
| `CoderGyanDetail.pdf` | Source document for the learning knowledge base |

## Prerequisites

- Node.js 18 or later
- A Groq API key
- A Pinecone API key
- A Pinecone index named `agenticrag`

The Pinecone index must support document upsert and text embedding search with the `chunk_text` field.

## Installation

1. Clone the repository and enter the project directory:

```powershell
git clone https://github.com/Abhisheky12/AgenticRagQueryChatbot.git
cd AgenticRagQueryChatbot
```

2. Install dependencies:

```powershell
npm install
```

3. Create a `.env` file in the project root:

```env
GROQ_API_KEY=your_groq_api_key
PINECONE_API_KEY=your_pinecone_api_key
```

## Prepare the Knowledge Base

Before starting the chatbot, create a Pinecone index named `agenticrag`, then index the PDF:

```powershell
node rag.js
```

The script reads `CoderGyanDetail.pdf`, splits it into overlapping text chunks, and upserts the chunks into Pinecone.

To index a different PDF, update the `filePath` value in `rag.js` or call `indexTheDocument()` from `prepare.js` with another file path.

## Run the Chatbot

Start the interactive terminal chatbot:

```powershell
node graph.js
```

Example:

```text
You: What courses do you offer?
AI: ...
You: Do you have any discounts?
AI: ...
```

Type `bye` to exit.

## How It Works

<p align="center">
  <img src="./assets/neon-workflow-infographic.png" alt="Agentic RAG workflow infographic" width="900">
</p>

1. The front-desk node receives the user's message.
2. The model decides whether the query is conversational, marketing-related, or learning-support-related.
3. Marketing queries use the built-in offers tool.
4. Learning queries use the retrieval tool to search Pinecone for relevant document context.
5. LangGraph combines the selected route with conversation memory and returns the final response.

## Environment Variables

| Variable | Description |
| --- | --- |
| `GROQ_API_KEY` | API key used to authenticate Groq model requests |
| `PINECONE_API_KEY` | API key used for Pinecone indexing and retrieval |

## Troubleshooting

- **Missing API key:** Confirm that `.env` exists in the project root and contains both variables.
- **Pinecone index not found:** Create an index named `agenticrag` in your Pinecone account.
- **Empty or irrelevant answers:** Re-run `node rag.js` and confirm that the expected PDF content was indexed.
- **PDF loading errors:** Confirm that `CoderGyanDetail.pdf` is present in the project root and is a readable PDF.
- **Module errors:** Run `npm install` again and use Node.js 18 or later.

## Security

Never commit `.env` or API keys to source control. The repository already ignores `.env` and `node_modules/`.
