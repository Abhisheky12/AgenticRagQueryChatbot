import { StateGraph } from "@langchain/langgraph";
import { StateAnnotation } from "./state.js";
import model from "./model.js";
import { getOffers, retrieveTool } from "./tool.js";
import { ToolNode } from "@langchain/langgraph/prebuilt";
import { MemorySaver } from "@langchain/langgraph";

import readline from "node:readline/promises";

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const marketingTools = [getOffers];
const marketingToolNode = new ToolNode(marketingTools);

const learningTools = [retrieveTool];
const learningToolNode = new ToolNode(learningTools);

async function frontDeskSupport(state) {
    // logic for frontdesk support
    const SYSTEM_PROMPT = `You are frontline support staff for Coder's Gyan, an ed-tech company that helps software developers excel in their careers through practical web development and Generative AI courses.

                           Be concise in your responses.

                           You can chat with students and help them with basic questions, but if the student is having a marketing or learning support query, do not try to answer the question directly or gather information.

                           Instead, immediately transfer them to the marketing team (promo codes, discounts, offers, and special campaigns) or learning support team (courses, syllabus coverage, learning paths, and study strategies) by asking the user to hold for a moment.

                           Otherwise, just respond conversationally.`


    const supportResponse = await model.invoke([
        {
            role: 'system',
            content: SYSTEM_PROMPT
        },
        ...state.messages
    ])

    const CATEGORIZATION_SYSTEM_PROMPT = `You are an expert customer support routing system. Your job is to detect whether a customer support representative is routing a user to a marketing team or learning support team, or if they are just responding conversationally.`;

    const CATEGORIZATION_HUMAN_PROMPT = `The previous conversation is an interaction between a customer support representative and a user.
                                          Extract whether the representative is routing the user to a marketing team or learning support team, or whether they are just responding conversationally.
                                          Respond with a JSON object containing a single key called "nextRepresentative" with one of the following values:

                                          If they want to route the user to the marketing team, respond with "MARKETING".
                                          If they want to route the user to the learning support team, respond with "LEARNING".
                                          Otherwise, respond only with the word "RESPOND".`;


    const categorizationResponse = await model.invoke([
        {
            role: 'system',
            content: CATEGORIZATION_SYSTEM_PROMPT
        },
        ...state.messages,
        supportResponse,
        {
            role: 'user',
            content: CATEGORIZATION_HUMAN_PROMPT
        }
    ], {
        response_format: {
            type: 'json_object'
        }
    })

    const categorizationOutput = JSON.parse(categorizationResponse.content);
    return {
        messages: [supportResponse],
        nextRepresentative: categorizationOutput.nextRepresentative
    }


}

async function marketingSupport(state) {
    // logic for marketing support

    const llmwithTools = model.bindTools(marketingTools);

    const SYSTEM_PROMPT = `You are part of the Marketing Team at Coder's Gyan, an ed-tech company that helps software developers excel in their careers through practical web development and Generative AI courses.

                           You specialize in handling questions about promo codes, discounts, offers, and special campaigns.

                           Answer clearly, concisely, and in a friendly manner. For queries outside promotions (course content, learning), politely redirect the student to the correct team.

                           Important: Answer only using given context, else say I don't have enough information about it.`;



    let trimmedHistory = state.messages;

    // Get the last message
    const lastMessage = trimmedHistory[trimmedHistory.length - 1];

    // If last message is from AI, remove it
    if (lastMessage && lastMessage.getType() === "ai") {
        trimmedHistory = trimmedHistory.slice(0, -1);
    }


    const marketingResponse = await llmwithTools.invoke([
        {
            role: 'system',
            content: SYSTEM_PROMPT
        },
        ...trimmedHistory
    ])

    return {
        messages: [marketingResponse]
    };
}

async function learningSupport(state) {
    // logic for learning support
   

    const llmwithTools = model.bindTools(learningTools);

    const SYSTEM_PROMPT = `You are part of the Learning Support Team at Coder's Gyan, an ed-tech company that helps software developers excel in their careers through practical web development and Generative AI courses.

                             You assist students with questions about available courses, syllabus coverage, learning paths, and study strategies.

                             Keep your answers concise, clear, and supportive. Strictly use information from retrieved context for answering queries. If the query is about learning issues, politely redirect the student to the respective team.

                             Important: Call retrieve_learning_knowledge_base tool 2 times if the tool result is not relevant to original query.`;

    let trimmedHistory = state.messages;

    // Get the last message
    const lastMessage = trimmedHistory[trimmedHistory.length - 1];

    // If last message is from AI, remove it
    if (lastMessage && lastMessage.getType() === "ai") {
        trimmedHistory = trimmedHistory.slice(0, -1);
    }


    const learningResponse = await llmwithTools.invoke([
        {
            role: 'system',
            content: SYSTEM_PROMPT
        },
        ...trimmedHistory
    ])

    return {
        messages: [learningResponse]
    };
}

function whoIsNext(state) {
    if (state.nextRepresentative === "MARKETING") {
        return "marketingSupport";
    }

    else if (state.nextRepresentative === "LEARNING") {
        return "learningSupport";
    }

    else if (state.nextRepresentative === "RESPOND") {
        return "__end__";
    }

    else {
        return "__end__";
    }
}

function isMarketingTool(state) {
    const lastMessage = state.messages[state.messages.length - 1];

    if (lastMessage.tool_calls.length) {
        return 'marketingTools';
    }

    return '__end__';
}

function isLearningTool(state) {
    const lastMessage = state.messages[state.messages.length - 1];

    if (lastMessage.tool_calls.length) {
        return 'learningTools';
    }

    return '__end__';
}


const graph = new StateGraph(StateAnnotation)
    .addNode('frontDeskSupport', frontDeskSupport)
    .addNode('marketingSupport', marketingSupport)
    .addNode('learningSupport', learningSupport)
    .addNode('marketingTools', marketingToolNode)
    .addNode('learningTools', learningToolNode)
    .addEdge('__start__', 'frontDeskSupport')
    .addEdge('marketingTools', 'marketingSupport')
    .addEdge('learningTools', 'learningSupport')
    .addConditionalEdges('frontDeskSupport', whoIsNext, {
        marketingSupport: 'marketingSupport',
        learningSupport: 'learningSupport',
        __end__: '__end__'
    })
    .addConditionalEdges('marketingSupport', isMarketingTool, {
        marketingTools: 'marketingTools',
        __end__: '__end__'
    })
    .addConditionalEdges('learningSupport', isLearningTool, {
        learningTools: 'learningTools',
        __end__: '__end__'
    })

const checkpointer = new MemorySaver();
const app = graph.compile(
    {checkpointer}
);

async function main() {
    try {
        while (true) {

            const question = await rl.question("You: ");

            if (question.toLowerCase() === "bye") break;

            const result = await app.invoke(
                {
                    messages: [
                        {
                            role: "user",
                            content: question
                        }
                    ]
                },
                {
                    configurable: {
                        thread_id: "id-1"
                    }
                }
            );

            console.log("STATE-",result);
            

            console.log(
                "AI:",
                result.messages[result.messages.length - 1].content
            );
        }

    } catch (error) {
        console.error("Error:", error.message);
    } finally {
        rl.close();
    }
}

await main();     



