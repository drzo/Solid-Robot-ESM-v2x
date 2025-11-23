# Chapter 4: Ghost / Embodied Chatbot

In the [previous chapter](03_natural_language_processing__nlp__pipeline_.md), we saw how the [Natural Language Processing (NLP) Pipeline](03_natural_language_processing__nlp__pipeline_.md) helps OpenCog understand human language and translate it into the [Atomspace](01_atomspace_.md), and vice-versa. That's great for processing single sentences, but how do we build a system that can have a real conversation, remember what was said, and maybe even interact with the physical world?

## The Problem: Beyond Simple Q&A - A Conversational Partner

Imagine you want to build more than just a language processor. You want an AI personality – maybe a helpful robot assistant, a character in a game, or a sophisticated customer service agent. This personality needs to:

1.  **Chat naturally:** Engage in back-and-forth dialogue, not just respond to one-off questions.
2.  **Remember context:** Keep track of the conversation history.
3.  **Use knowledge:** Access the main [Atomspace](01_atomspace_.md) to answer questions or make decisions based on what OpenCog knows.
4.  **Perceive the world:** If it's controlling a robot or has sensors, it needs to incorporate information like "What do I see right now?" into the conversation.
5.  **Act in the world:** Trigger actions, like moving a robot arm, based on the conversation or its goals.

How can we combine dialogue management, knowledge access, sensory input, and action control into one coherent system? This is where **Ghost** comes in.

## Ghost: The Personality and Interaction Hub

Think of **Ghost** as the **central personality and interaction hub** for an OpenCog-based AI. It's like the friendly front-desk agent for the entire OpenCog system.

*   **It manages conversations:** Ghost handles the flow of dialogue, deciding what to say next based on what the user says and the current situation.
*   **It connects to the brain:** It constantly communicates with the [Atomspace](01_atomspace_.md) (via the [CogServer](02_cogserver_.md)) to retrieve information, store new facts learned during the conversation, and understand the AI's current state.
*   **It uses the senses:** Ghost can access information placed into the Atomspace by sensory systems (like computer vision). If the vision system puts an Atom saying `(See (ConceptNode "red_ball"))` into the Atomspace, Ghost can become aware of the red ball.
*   **It triggers actions:** Based on the conversation or its internal state, Ghost can request actions to be performed, often by placing goal Atoms into the Atomspace that other systems (like robot controllers) are watching for.

It's designed to be compatible with **ChatScript**, a popular language for writing chatbot rules, but Ghost *extends* ChatScript's capabilities by deeply integrating with the [Atomspace](01_atomspace_.md).

```mermaid
graph TD
    User --> Ghost(Ghost: Personality & Interaction Hub);

    subgraph OpenCog System
        Ghost -- Reads/Writes --> Atomspace([Atomspace: Knowledge Base]);
        NLP([NLP Pipeline]) -- Processes Language --> Ghost;
        Ghost -- Generates Language --> NLP;
        Sensory(Sensory Input<br/>e.g., Vision) -- Adds Info --> Atomspace;
        Actions(Action Systems<br/>e.g., Robot Control) -- Triggered by --> Atomspace;
        Ghost -- Places Goals --> Atomspace;
    end

    Ghost --> User;

    style Ghost fill:#f9a,stroke:#333,stroke-width:2px
```

### Key Concept 1: Dialogue Management (ChatScript+)

At its core, Ghost needs to manage conversations. It uses a system inspired by ChatScript. ChatScript uses rules like:

*   **User Input Pattern:** `(I like *)` -> If the user says something like "I like pizza".
*   **Bot Response:** `(That's nice! What kind of * do you like?)` -> The bot might respond "That's nice! What kind of pizza do you like?".

Ghost takes this idea but adds a crucial twist: its rules aren't just based on text patterns. They can also check the [Atomspace](01_atomspace_.md)!

*   **Ghost Rule Example (Conceptual):**
    *   **Condition:** User says `(What do you see?)` AND the [Atomspace](01_atomspace_.md) contains `(See (ConceptNode "cat"))`.
    *   **Response:** "I see a cat."

This allows the conversation to be grounded in the AI's actual knowledge and perception.

### Key Concept 2: Atomspace Integration

This is Ghost's superpower compared to standard chatbots.

*   **Reading:** Ghost can query the [Atomspace](01_atomspace_.md) to answer user questions ("What is a cat?"), check facts ("Is the door open?"), or understand the current context.
*   **Writing:** Ghost can add information learned from the conversation to the [Atomspace](01_atomspace_.md). If the user says "My name is Bob," Ghost can store `(UserName (ConceptNode "Bob"))` in the Atomspace for later use.

### Key Concept 3: Embodiment (Sensing and Acting)

Ghost connects the conversation to the physical (or virtual) world:

*   **Sensing:** Other OpenCog components process sensory data (like video feeds) and put relevant information into the [Atomspace](01_atomspace_.md) (e.g., `(ObjectDetected (ConceptNode "cup") (Position 1.2 0.5 0.0))`). Ghost can then access this information and talk about it ("I see a cup on the table.").
*   **Acting:** Ghost can decide an action is needed based on the dialogue (User: "Pick up the cup"). It does this by putting a goal into the [Atomspace](01_atomspace_.md) (e.g., `(Goal (ActionNode "pickup") (ObjectNode "cup"))`). Other systems monitoring the Atomspace (like a robot control module) see this goal and try to execute it.

This makes Ghost an **Embodied Chatbot** – its conversation is linked to perception and action in its environment.

## Using Ghost: A Simple Interaction

Imagine you're talking to an OpenCog robot powered by Ghost.

1.  **You:** "Hello there!"
    *   **Ghost:** Uses the [NLP Pipeline](03_natural_language_processing__nlp__pipeline_.md) to understand. Finds a simple greeting rule. Uses NLG (Natural Language Generation) via the pipeline to respond.
    *   **Robot:** "Hello! How can I help you today?"

2.  **You:** "What do you see?"
    *   **Ghost:** Understands the question. It queries the [Atomspace](01_atomspace_.md) for Atoms representing current visual input (e.g., `(See (ConceptNode "red_block"))`, `(See (ConceptNode "blue_sphere"))`).
    *   **Ghost:** Finds these Atoms. Uses NLG to formulate a response based on this knowledge.
    *   **Robot:** "I see a red block and a blue sphere."

3.  **You:** "Pick up the red block."
    *   **Ghost:** Understands the command. It identifies the action ("pick up") and the object ("red block").
    *   **Ghost:** Creates a goal Atom like `(Goal (ActionNode "pickup") (ObjectNode "red_block"))` and adds it to the [Atomspace](01_atomspace_.md) via the [CogServer](02_cogserver_.md).
    *   **Ghost:** Might also generate a response.
    *   **Robot:** "Okay, I will try to pick up the red block." (Meanwhile, the robot control system sees the goal in the Atomspace and starts executing the pickup action).

This interaction shows Ghost coordinating language understanding, knowledge retrieval (from sensory input in the Atomspace), action triggering, and language generation.

## Under the Hood: How Ghost Processes Input

Let's trace the "What do you see?" example step-by-step:

1.  **User Input:** The user types or says "What do you see?".
2.  **NLP Input:** The text goes to the [NLP Pipeline](03_natural_language_processing__nlp__pipeline_.md), which parses it and converts it into a semantic representation in the [Atomspace](01_atomspace_.md) (e.g., representing a question about the agent's visual perception).
3.  **Ghost Activation:** Ghost notices this new input representation in the Atomspace.
4.  **Rule Matching:** Ghost searches its dialogue rules. It finds a rule designed to handle "what do you see?" questions.
5.  **Atomspace Query:** This rule triggers a query to the [Atomspace](01_atomspace_.md) asking "What atoms represent things currently being seen?". The query might look conceptually like `(Get (Matching (See *)))`.
6.  **Atomspace Response:** The [Atomspace](01_atomspace_.md) (via [CogServer](02_cogserver_.md)) returns a list of matching Atoms, e.g., `(See (ConceptNode "red_block"))`, `(See (ConceptNode "blue_sphere"))`.
7.  **Response Planning:** Ghost takes this list of perceived objects. The matched dialogue rule tells it how to structure the answer.
8.  **NLG Request:** Ghost sends the information ("red_block", "blue_sphere") and the desired sentence structure to the NLG part of the [NLP Pipeline](03_natural_language_processing__nlp__pipeline_.md).
9.  **Sentence Generation:** The NLG module constructs the English sentence "I see a red block and a blue sphere."
10. **Output:** The sentence is sent back to the user interface (e.g., displayed on screen or spoken by the robot).

Here's a simplified sequence diagram:

```mermaid
sequenceDiagram
    participant User
    participant GhostSystem as Ghost
    participant NlpPipeline as NLP
    participant Atomspace
    participant SensorySystem as Vision

    User->>Ghost: Input: "What do you see?"
    Ghost->>NLP: Process Input Text
    NLP->>Atomspace: Add semantic representation of question
    Note over Vision, Atomspace: Vision system continuously adds<br/>`(See ...)` Atoms to Atomspace
    Ghost->>Atomspace: Query: What `(See ...)` Atoms exist?
    Atomspace-->>Ghost: Return: `(See red_block)`, `(See blue_sphere)`
    Ghost->>NLP: Generate Response based on objects
    NLP-->>Ghost: Sentence: "I see a red block and a blue sphere."
    Ghost-->>User: Output: "I see a red block..."

```

**Where is the code?**

The Ghost system involves several parts of OpenCog:

*   **Dialogue Rules:** Often written in Scheme or using ChatScript-like files, defining the conversational patterns. These might be located in specific directories related to the application (e.g., a robot's personality).
*   **Core Ghost Logic:** C++ and Scheme code within OpenCog that interprets these rules, interacts with the [Atomspace](01_atomspace_.md), and coordinates with NLP. This might be found in directories like `opencog/nlp/ghost/` or related areas.
*   **Atomspace Hooks:** Scheme functions or C++ agents that allow Ghost rules to query or modify the [Atomspace](01_atomspace_.md) directly.

You typically interact with Ghost by providing input (text) and receiving output (text), or by observing the actions it triggers via the [Atomspace](01_atomspace_.md). Modifying its behavior involves editing its dialogue rules and potentially the Scheme functions that connect those rules to the Atomspace.

## Conclusion

**Ghost** provides the conversational "personality" for an OpenCog system. It manages dialogue flow, leveraging ChatScript-like rules but enhancing them with deep **[Atomspace](01_atomspace_.md) integration**. This allows Ghost to base conversations on the AI's knowledge, incorporate **sensory input**, and trigger **actions**, making it suitable for **embodied** AI agents like robots or virtual characters. It acts as the bridge between language interaction and the underlying cognitive processes and world model stored in the Atomspace.

You've now seen how OpenCog handles knowledge ([Atomspace](01_atomspace_.md)), communication ([CogServer](02_cogserver_.md)), language ([NLP Pipeline](03_natural_language_processing__nlp__pipeline_.md)), and conversation/embodiment ([Ghost](04_ghost___embodied_chatbot_.md)). But how does an embodied agent perceive the world in more detail, especially dynamic environments?

Ready to explore perception? Let's dive into [OpenPsi](05_openpsi_.md), OpenCog's framework for modeling perception and action in dynamic environments.

---

Generated by [AI Codebase Knowledge Builder](https://github.com/The-Pocket/Tutorial-Codebase-Knowledge)