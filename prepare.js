
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { Pinecone } from "@pinecone-database/pinecone";
import "dotenv/config";        

const pinecone = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY,
});

export const indexTheDocument = async (filePath) => {
    // 1. Extract text from PDF
    const loader = new PDFLoader(filePath,{  
        splitPages: false,
    });

    const docs = await loader.load();

    const text = docs.map((doc) => doc.pageContent).join("\n");

    // 2. Split text into chunks
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 500,
        chunkOverlap: 100,
    });

    const chunks = await splitter.splitText(text);

    console.log("Total chunks:", chunks.length);

    // 3. Connect to existing Pinecone index
    const pineconeIndex = pinecone.index({
        name: "agenticrag",  
    });

    // 4. Prepare documents using the schema's required field
    const documents = chunks.map((chunk, i) => ({
        _id: `chunk-${i}`,
        chunk_text: chunk,  //=>this is one chunk string ,it will automatically convert into vector embedding and then will store in pinecone
        title: `PDF chunk ${i}`,
        chunkIndex: i,
    }));
  
    // 5. Insert documents; Pinecone generates embeddings
    await pineconeIndex.documents.upsert({
        documents,
    });

    console.log("Data inserted into Pinecone successfully!");
};



         