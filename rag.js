import { indexTheDocument } from "./prepare.js";

const filePath='./CoderGyanDetail.pdf'

async function RAG(params) {
    //document content extracting 
    await indexTheDocument(filePath);
}
RAG();

  