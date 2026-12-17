
import {
    END,
    START,
    StateGraph,
} from "@langchain/langgraph";

import {
    AssistantState,
} from "../state/assistant.state.js";

import { intentNode } from "../nodes/intent.node.js";
import { routerNode } from "../nodes/router.node.js";
import { catalogNode } from "../nodes/catalog.node.js";
import { templateDetailsNode } from "../nodes/template-details.node.js";
import { subscriptionNode } from "../nodes/subscription.node.js";
import { knowledgeNode } from "../nodes/knowledge.node.js";
import { greetingNode } from "../nodes/greeting.node.js";
import { fallbackNode } from "../nodes/fallback.node.js";
import { responseNode } from "../nodes/response.node.js";
import { storefrontNode, presentNode } from "../../../storefront/nodes.js";

export const assistantGraph = new StateGraph(AssistantState)

    // Register nodes
    .addNode("storefront", (state) => storefrontNode.execute(state))
    .addNode("present", (state) => presentNode.execute(state))
    .addNode(
        "classify_intent",
        (state) => intentNode.execute(state)
    )
    .addNode(
        "router",
        (state) => routerNode.execute(state)
    )
    .addNode(
        "catalog",
        (state) => catalogNode.execute(state)
    )
    .addNode(
        "template_details",
        (state) => templateDetailsNode.execute(state)
    )
    .addNode(
        "subscription",
        (state) => subscriptionNode.execute(state)
    )
    .addNode(
        "knowledge",
        (state) => knowledgeNode.execute(state)
    )
    .addNode(
        "greeting",
        (state) => greetingNode.execute(state)
    )
    .addNode(
        "fallback",
        (state) => fallbackNode.execute(state)
    )
    .addNode(
        "generate_response",
        (state) => responseNode.execute(state)
    )

    // Menus, selections and policy answers are resolved before any LLM call
    .addEdge(START, "storefront")
    .addConditionalEdges(
        "storefront",
        (state) => state.response ? "present" : "classify_intent",
        { present: "present", classify_intent: "classify_intent" }
    )
    .addEdge("classify_intent", "router")

    // Route by extracted intent
    .addConditionalEdges(
        "router",
        (state) => state.route ?? "fallback",
        {
            catalog: "catalog",
            template_details: "template_details",
            subscription: "subscription",
            knowledge: "knowledge",
            greeting: "greeting",
            fallback: "fallback",
        }
    )

    .addEdge("catalog", "present")
    .addEdge("template_details", "present")
    .addEdge("subscription", "present")
    .addEdge("knowledge", "generate_response")
    .addEdge("generate_response", "present")
    .addEdge("greeting", "present")
    .addEdge("fallback", "present")
    .addEdge("present", END)

    .compile();
