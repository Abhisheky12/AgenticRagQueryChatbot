import { tool } from "@langchain/core/tools";
import { Pinecone } from "@pinecone-database/pinecone";
import { z } from "zod";

const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY
});

// Connect to existing Pinecone index
const pineconeIndex = pinecone.index({
    name: "agenticrag"
});

// 1. Create a tool
export const getOffers = tool(
    async () => {
        return JSON.stringify([
            {
                code: 'LAUNCH',
                discount_percent: 20
            },
            {
                code: 'FIRST_20',
                discount_percent: 40
            }
        ])
    },
    {
        name: "offers_query_tool",
        description: "call this tool to get the available discounts and offers",
        // schema: z.object({

        // })
    }
);

export const retrieveTool = tool(
    async ({ query }) => {

        // Search relevant documents in Pinecone
        const results = await pineconeIndex.documents.search({
            topK: 5,
            scoreBy: [
                {
                    type: "embed",
                    field: "chunk_text",
                    query: query,
                },  
            ],
            includeFields: ["chunk_text", "title"],
        });

        // Extract retrieved content
        const context = results.matches
            .map((hit) => hit.chunk_text)
            .join("\n\n");
      
        return context || "No relevant information found.";  
    },
    {
        name: "learning_support_retrieval",
        description: "Retrieve information about Coder's Gyan courses, syllabus, learning paths and study strategies.",
        schema: z.object({
            query: z.string().describe("The user's question about Coder's Gyan courses, syllabus, learning paths, or study strategies.")
        })
    }
);





