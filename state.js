import { Annotation, MessagesAnnotation } from "@langchain/langgraph";

export const StateAnnotation = Annotation.Root({
    ...MessagesAnnotation.spec,
    nextRepresentative: Annotation(), 

});  



// MessagesAnnotation.spec ka output conceptually kuch aisa hota hai:
// {
//     messages: Annotation({
//         reducer: messagesStateReducer,
//         default: () => []
//     })
// }

//structure of state that is recived in node will be 
// state = {
//     messages: [], 
//     nextRepresentative: undefined
// };


