# Chapter 5: OpenPsi

In the [previous chapter](04_ghost___embodied_chatbot_.md), we met [Ghost](04_ghost___embodied_chatbot_.md), the system that manages conversations and connects language to actions for an embodied agent like a robot. Ghost can understand commands like "Pick up the red block" and trigger the robot to act. But what if the robot needs to decide what to do *on its own*? What makes it *want* to pick up the block in the first place? How does it handle having multiple goals or needs, like needing to recharge its battery *and* wanting to find a specific object?

## The Problem: What Makes the Agent Tick?

Imagine our robot friend from the last chapter. It's sitting in a room with a few blocks and a charging station. How does it decide what to do next?
*   Should it look for the red block you asked for earlier?
*   Should it go recharge because its battery is low?
*   Should it just explore the room randomly?

A simple command-following system isn't enough for autonomous behavior. The robot needs an internal "drive" – a way to represent its own goals, needs, or maybe even simple feelings, and a mechanism to choose actions based on these internal states and what it perceives in the world. It needs a motivation and decision-making center.

This is the role **OpenPsi** aims to fill.

## OpenPsi: The Agent's Motivation and Decision Center

Think of **OpenPsi** as the part of the OpenCog agent's "mind" responsible for its **motivation and decision-making**. It's designed to model the agent's internal psychological state and use that state to drive what the agent does next.

*   **Internal States:** OpenPsi deals with representing things inside the agent, like:
    *   **Goals:** What the agent is trying to achieve (e.g., "Find the red block").
    *   **Needs:** Basic requirements the agent needs to fulfill (e.g., "Recharge battery").
    *   **(Historically) Emotions:** Simple models of feelings (e.g., "Happy" after achieving a goal, or "Anxious" when a need is unmet). *Note: This aspect is complex and often needs careful design.*
*   **Action Selection:** Based on these internal states *and* the current situation (what the agent senses in the world), OpenPsi helps choose the next action. Should it prioritize recharging over searching? Should it explore if it doesn't see what it's looking for?

Analogy: Think about yourself. If you feel hungry (internal state: need), and you see an apple (external situation: perception), your internal decision-making process (like OpenPsi) might lead you to choose the action "pick up and eat the apple." OpenPsi tries to model a similar process for an AI agent.

It often works by combining representations of these internal states (stored in the [Atomspace](01_atomspace_.md)) with a set of rules that link states and situations to potential actions.

```mermaid
graph TD
    subgraph Agent's Internal World
        InternalStates[Internal States<br/>(Goals, Needs, Feelings)<br/>in Atomspace]
    end

    subgraph External World
        Perception[Perception<br/>(What the agent sees/hears)<br/>in Atomspace]
    end

    InternalStates --> OpenPsiLogic{OpenPsi Logic<br/>(Rules & Decision Making)};
    Perception --> OpenPsiLogic;

    OpenPsiLogic -- Chooses --> Action[Selected Action<br/>(e.g., Goal in Atomspace)];

    Action --> AgentBehavior[Agent Behavior<br/>(Robot moves, System reasons)];

    style OpenPsiLogic fill:#fadfad,stroke:#333,stroke-width:2px
```

### Key Concept 1: Representing Internal States

How does OpenCog know the robot "needs" to recharge or "wants" to find a block? These internal states are typically represented as Atoms in the [Atomspace](01_atomspace_.md).

*   A goal might be an Atom like: `(Goal (ConceptNode "FindRedBlock"))`
*   A need might be: `(Need (ConceptNode "RechargeBattery") (Satisfaction 0.2))` where `Satisfaction` is a value indicating how urgent the need is (low satisfaction = high urgency).
*   A simple feeling could be: `(Feeling (ConceptNode "Happy") (Intensity 0.8))`

These Atoms make the agent's internal state explicit and readable by other parts of the system, including the OpenPsi logic.

### Key Concept 2: Action Selection Rules

OpenPsi uses rules to connect these internal states and the external situation to possible actions. These rules often live within or are executed by the [Unified Rule Engine (URE)](06_unified_rule_engine__ure_.md), which we'll cover in the next chapter. The *idea* behind these rules is driven by OpenPsi's purpose.

A conceptual rule might look like this:

*   **IF** the agent has a `Need (RechargeBattery)` with low `Satisfaction`
*   **AND** the agent `Sees (ChargingStation)`
*   **THEN** strongly suggest the `Action (GoTo ChargingStation)`.

Another rule:

*   **IF** the agent has a `Goal (FindRedBlock)`
*   **AND** the agent `Sees (RedBlock)`
*   **THEN** suggest the `Action (PickUp RedBlock)`.

### Key Concept 3: Connecting State to Action

The core job of OpenPsi is to provide the framework and logic that bridges the gap between the agent's internal feelings/goals/needs and its outward behavior. It evaluates the current situation against the rules, considers the priorities (e.g., is recharging more urgent than finding the block right now?), and selects the most appropriate action to pursue.

## Using OpenPsi: Deciding Between Recharging and Searching

Let's revisit our robot in the room. How does OpenPsi help it decide what to do?

**Scenario:**
*   **Internal State (in Atomspace):**
    *   `Goal (FindRedBlock) (Importance 0.7)`
    *   `Need (RechargeBattery) (Satisfaction 0.1)` (Very low satisfaction, high urgency!)
*   **Perception (in Atomspace):**
    *   `See (ChargingStation)`
    *   `See (BlueBlock)`
    *   `See (GreenCube)`
    *   *(No RedBlock is visible)*

**OpenPsi Logic (Conceptual Rules evaluated, perhaps by the URE):**

1.  **Recharge Rule:**
    *   Checks: `Need (RechargeBattery)` satisfaction is low (0.1 is very low). Agent `Sees (ChargingStation)`.
    *   Result: Matches! Suggests `Action (GoTo ChargingStation)` with high priority (because satisfaction is low).

2.  **Find Block Rule (Pickup):**
    *   Checks: `Goal (FindRedBlock)` exists. Agent `Sees (RedBlock)`.
    *   Result: Does NOT match (RedBlock is not seen).

3.  **Find Block Rule (Explore):**
    *   Checks: `Goal (FindRedBlock)` exists. Agent does NOT `See (RedBlock)`.
    *   Result: Matches! Suggests `Action (Explore)` with medium priority (based on Goal Importance 0.7).

**Decision Making:**

*   OpenPsi (or the system implementing its logic) compares the suggested actions and their priorities.
*   `Action (GoTo ChargingStation)` has high priority due to the urgent need.
*   `Action (Explore)` has medium priority.
*   The decision is made to prioritize recharging.

**Output:**

*   The system places a high-priority goal or command into the [Atomspace](01_atomspace_.md), such as: `SelectedGoal (GoTo ChargingStation)`
*   The robot's action execution system (like the one used by [Ghost](04_ghost___embodied_chatbot_.md)) picks up this `SelectedGoal` and starts moving towards the charging station.

In this way, OpenPsi provides a mechanism for the agent to make autonomous decisions based on its internal state and perception, not just direct commands.

## Under the Hood: How Does OpenPsi Work?

OpenPsi is often more of a conceptual framework or a set of interacting components rather than a single, standalone program. Its logic is frequently implemented using rules within the [Unified Rule Engine (URE)](06_unified_rule_engine__ure_.md).

Here’s a step-by-step walkthrough of the decision process:

1.  **State Representation:** Internal states (goals, needs, etc.) and perceptual information are continuously updated as Atoms in the [Atomspace](01_atomspace_.md). Needs might have associated values (like Satisfaction) updated by other processes (e.g., a process tracking battery level).
2.  **Rule Evaluation:** The [Unified Rule Engine (URE)](06_unified_rule_engine__ure_.md), configured with OpenPsi-style rules, constantly monitors the [Atomspace](01_atomspace_.md).
3.  **Matching:** The URE finds rules whose conditions match the current Atoms in the Atomspace (e.g., the Recharge Rule matches the low battery need and seeing the station).
4.  **Action Suggestion:** Matching rules "fire" and propose actions. These proposals might be new Atoms placed in the Atomspace, perhaps `PotentialAction` Atoms with associated priority values derived from the urgency of needs or importance of goals.
5.  **Selection:** A dedicated selection mechanism (which could be part of OpenPsi logic, or another URE process) examines the proposed actions and their priorities. It chooses the "best" one based on some criteria (e.g., highest priority).
6.  **Goal Setting:** The chosen action is typically translated into a definitive goal or command Atom (like `SelectedGoal`) and placed in the [Atomspace](01_atomspace_.md).
7.  **Execution:** Action execution systems (like robot controllers or other cognitive processes) monitor the Atomspace for these `SelectedGoal` Atoms and carry them out.

Here's a sequence diagram illustrating this flow:

```mermaid
sequenceDiagram
    participant SensoryInput
    participant InternalStateMonitor as State Monitor
    participant Atomspace
    participant RuleEngine as URE (with OpenPsi rules)
    participant ActionSelection
    participant ActionExecutor

    SensoryInput->>Atomspace: Add `See(ChargingStation)`
    StateMonitor->>Atomspace: Update `Need(Recharge)` Satisfaction to 0.1
    RuleEngine->>Atomspace: Query current state (Needs, Goals, Sensory)
    Atomspace-->>RuleEngine: Return relevant Atoms
    Note over RuleEngine: Recharge Rule matches! Explore Rule matches!
    RuleEngine->>ActionSelection: Propose `Action(GoTo ChargingStation)` (High Priority)
    RuleEngine->>ActionSelection: Propose `Action(Explore)` (Medium Priority)
    ActionSelection->>ActionSelection: Choose `GoTo ChargingStation` (highest priority)
    ActionSelection->>Atomspace: Add `SelectedGoal(GoTo ChargingStation)`
    ActionExecutor->>Atomspace: Query for `SelectedGoal`
    Atomspace-->>ActionExecutor: Return `SelectedGoal(GoTo ChargingStation)`
    ActionExecutor->>ActionExecutor: Execute GoTo ChargingStation action
```

**Where is the code?**

As mentioned, OpenPsi isn't always a single directory. Its functionality relies on:

*   **Atomspace:** To store the internal states and perceptions. ([Atomspace](01_atomspace_.md))
*   **URE:** To execute the rules that link states to actions. ([Unified Rule Engine (URE)](06_unified_rule_engine__ure_.md))
*   **Scheme/Python Scripts or C++ Code:** Specific code defines the structure of needs, goals, feelings, and the logic for updating them. Custom rules for the URE are written (often in Scheme) to implement the core OpenPsi decision logic. You might find relevant code or configuration in directories related to specific applications (like robot control) or potentially under `opencog/python/opencog/psi/` or within the URE framework `opencog/rule-engine/`.

Here's a *conceptual* example of what an OpenPsi-style rule might look like in Scheme, intended for the URE:

```scheme
;; Conceptual URE rule implementing OpenPsi logic
;; This is illustrative, not exact code.

(BindLink ;; A type of rule in URE

  ;; --- Conditions to Match ---
  (AndLink ;; All conditions must be true
    (EvaluationLink ;; Check for the need state
      (PredicateNode "Need")
      (ListLink (ConceptNode "AgentSelf") (ConceptNode "RechargeBattery"))
      ;; We'd also need a way to check the Satisfaction value is low here...
      ;; (This part is simplified for clarity)
    )
    (EvaluationLink ;; Check if the agent sees the station
      (PredicateNode "See")
      (ListLink (ConceptNode "AgentSelf") (ConceptNode "ChargingStation"))
    )
  )

  ;; --- Action to Suggest if Conditions Match ---
  (ExecutionLink ;; Represents performing an action
    (ActionNode "GoTo")
    (ConceptNode "ChargingStation")
    ;; We would attach a TruthValue here indicating high priority
  )

  ;; This rule binds the condition (low battery & see station)
  ;; to the action (go to station) with high priority.
)
```

This conceptual rule tries to find a situation where the agent needs recharging and sees the station. If found, it suggests the action `GoTo ChargingStation`, implicitly with high priority. The actual implementation within the URE would handle the details of checking values and assigning priorities more formally.

## Conclusion

**OpenPsi** provides the conceptual framework within OpenCog for modeling an agent's internal psychological state – its goals, needs, and potentially simple emotions. It uses this internal state, combined with perception of the external world, to drive **action selection** through a set of rules. This allows an OpenCog agent to behave more autonomously, making decisions based on its own motivations rather than just following external commands. It's the engine behind the agent's "wants" and "needs."

The rules that implement OpenPsi's logic are often handled by a powerful, general-purpose system within OpenCog. Ready to learn how OpenCog manages and executes these kinds of rules?

Let's dive into the [Unified Rule Engine (URE)](06_unified_rule_engine__ure_.md) next!

---

Generated by [AI Codebase Knowledge Builder](https://github.com/The-Pocket/Tutorial-Codebase-Knowledge)