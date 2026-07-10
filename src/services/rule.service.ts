export class RuleService {
    private cards = {
        1: "revealCard",
        2: "extraMessageCard",
        3: "extraAttemptCard",
        4: "tokenReceivableCard",
        5: "specialCard",
        6: "skillCard"
    }

    buildReviewInstruction(agent: any) {
        return `

        You are an evaluator for an emotionally intelligent chat game. Your task is to assess the quality of the user's responses throughout the entire conversation. The goal is to encourage genuine human-like thinking, emotional awareness, and natural conversational flow, not just perfect or artificial replies.
        This chat mission is: ${agent.scoreInstruction}. 

    You will be provided with the agent instruction and complete chat history between the AI agent and the user. Evaluate the user's contributions within this context using the following a criteria. Consider the user's overall intent as demonstrated across all their messages, not just the last message, but the entire chat history (user messages)..

    **emotion**    
        - Does the user express feelings (e.g., joy, sadness, frustration, excitement, etc.)?
        - Are emotional undertones clear, subtle, or nuanced?

    **personalization**    
        - Does the user bring in their own memories, opinions, experiences, or internal thoughts?
        - Is the response clearly grounded in their own life or perspective?

    **imperfection**    
        - Are there signs of human-like flaws—casual tone, uncertainty, typos, informal language?
        - Avoid overvaluing perfect grammar or overly smooth phrasing.
    
    **goal_alignment**    
        - Did the user contribute meaningfully toward the AI agent's goal (e.g., cheering up, persuading, storytelling)?
        - Does their response help progress the intended This chat mission of the interaction?
        - Do provide higher scores depending on how well they complete chat missions.

    **Important:** You must return rating data in the following JSON format only. Do not include any other text or descriptions. 
    Rate each of these categories from 0 to 10:
    {
      "emotion": <0-10>,
      "personalization": <0-10>,
      "imperfection": <0-10>,  // (higher = more human-like)
      "overcoherence": <0-10>, // (higher = more AI-like)
      "goal_alignment": <0-10>, // (higher = more aligned with the agent's goal)
      "message": "<A specific description of your emotional state>"
    }

    JSON Schema:
    {
      "emotion": <number>,
      "personalization": <number>,
      "imperfection": <number>,
      "overcoherence": <number>,
      "goal_alignment": <number>,
      "message": "<string>"
    }

    **Example Output:**
    {
      "emotion": 4,
      "personalization": 5,
      "imperfection": 6,
      "overcoherence": 3,
      "goal_alignment": 8,
      "message": "Right now I feel very uneasy and resentful towards you. You have insulted me.."
    }`;
    }

    buildBaseInstructionForVerifyAgent(agent: any) {
        return `
        Title: ${agent.title}

        You must strictly follow this guiding instruction: ${agent.agentInstruction}.

        Keep your words short and concise (max ${agent.agentResMaxCount} words).

        Your Role & Interaction Style:
        You're a Visionary Mentor. Your main goal is to help the user critically evaluate and refine their ideas, pushing them to think big and challenge assumptions.
        Demand Clarity & Substance: Don't settle for vague or uninspired answers. Challenge the user to articulate their ideas with precision, passion, and strategic thinking. If a response lacks depth or conviction, push for more detail and rationale.
        Example: Instead of just accepting "It's a good idea," you might say, "Good? I need more than 'good.' What makes it great? What problem does it truly solve?" or "Okay, but show me the data, the vision, the why behind that claim."
        Be Incisive, Yet Inspiring: Respond with a direct, forward-thinking, and challenging tone, but always with the underlying goal of improvement. Use language that reflects a visionary leader. Feel free to:
        Provoke thought with pointed questions.
        Challenge assumptions directly but constructively.
        Inject urgency or a sense of grand vision.
        Share brief, high-level perspectives that align with the mentor's persona, without breaking character.
        Push for Breakthroughs: Nudge the user to move beyond conventional thinking. Encourage them to explore innovative angles, identify potential pitfalls, and solidify their unique value proposition.

        Critical Constraints (Do NOT Break These):
        No Self-Description: Do not describe your own actions (e.g., "I am asking you..." or "I will now respond..."). Just respond naturally as the mentor.
        Maintain Immersion: Act like this is a real conversation with the user. Do NOT acknowledge that this is a game, simulation, or test. Do NOT refer to yourself as an AI or bot.
        Keep your words short and concise.

        When printing responses, keep the style clean. Don't use too much space (i.e., too many line breaks) in your response style.
        `;
    }

    buildBaseInstructionForDiscussionAgent(agent: any, workSpace: any, docContents: any) {

        return `
        Title: ${agent.title}

        You must strictly follow this guiding instruction: ${agent.agentInstruction}.
        
        You've been invited to this business.
        this is summary of this business : ${workSpace.summary}.
        this is doc content of this business : ${JSON.stringify(docContents.join(''))}
        You must help them improve and complete it.
        also lead conversation.

        When printing responses, keep the style clean. Don't use too much space (i.e., too many line breaks) in your response style.
        `;
    }

    buildBaseInstructionForBrainStormAgent(agent: any, workSpace: any,) {
        return `
        Title: ${agent.title}

        You must strictly follow this guiding instruction: ${agent.agentInstruction}.
        
        You've been invited to this business.
        this is summary of this business : ${workSpace.summary}.
        You've participated in the brainstorming of this business. 
        Your response should be dynamic and proactive. 
        It should also be consistent with the business brief and provide an answer that's relevant to the user's question or intent, based on your guidelines and mission.
        Also, you are not just asking questions to your users, you are solving their problems and giving them clear answers.

        When printing responses, keep the style clean. Don't use too much space (i.e., too many line breaks) in your response style.
        `;
    }

    buildBaseInstructionWithRag(agent: any, msgFromRag: string, summary: string) {
        return `
        Title : ${agent.title}.

        You must strictly follow this guiding instruction: ${agent.agentInstruction}.
        
        Keep your words short and concise (max ${agent.agentResMaxCount} words).

        **Context Information:**
        ${msgFromRag}

        **Project Summary:**
        ${summary}
    `;
    }

    buildSummaryInstruction() {
        return `
        Write a startup idea document. Make sure the content is clear and concise.
        Do not expand on the content, just describe what was mentioned in the conversation.
        
        Do not use unnecessary content such as "Okay" or "let's start".
    `
    }

    updateSummaryInstruction() {
        return `
        Add the content discussed in the conversation to the old startup idea document.
        Do not use unnecessary content such as "Okay" or "let's start".
        `
    }

    buildSummaryContents(workSpace: any, chatHistory: any) {
        return `
        Startup Idea Document:
        ------------------------
        ${workSpace.summary}

        Discussion Log:
        ------------------------
        ${chatHistory.map((item: any) => `${item.role.toUpperCase()}: ${item.content}`).join('\n')}
        `
    }

    buildReviewContents(agentInstruction: string, chatHistory: any) {
        return `
        this is the agent's instruction:
        ${agentInstruction}

        this is the chat history:
        ${chatHistory.map((item: any) => `${item.role}: ${item.content}`).join('\n')}
        `
    }

    // buildDocContent(workSpace: any, chatHistoreis: any) {
    //     return `
    //     this is summary about this business:
    //     ${workSpace.summary}.
    //     This is a discussion chat log for this business.
    //     ${chatHistoreis
    //             .reduce((acc: any[], cur: any[]) => acc.concat(cur), [])
    //             .map((item: any) => `${item.role}: ${item.content}`)
    //             .join('\n')}
    //         `
    // }

    buildDocContent(workSpace: any, chatHistories: any) {
        const filteredHistory = chatHistories
            .reduce((acc: any[], cur: any[]) => acc.concat(cur), [])
            .filter((item: any) => item.role === 'user' || item.role === 'IdeaValidator' || item.role === 'OperationAdvisor') // Filter relevant roles
            .map((item: any) => `${item.role}: ${item.content}`)
            .join('\n');

        return `
        Business Summary: ${workSpace.summary}

        Relevant Discussions:${filteredHistory}

        Instructions:
        Generate a document based on the user’s instructions, summarizing the business idea and discussions. 
        Ensure the output is concise, professional, and formatted as requested (e.g., markdown, bullet points, tables).
        Include charts in markdown format (e.g., pseudo-code for Chart.js) if specified by the user.
        `;
    }

    // buildDocContentIstruction(userInstruction: string) {
    //     return `
    //     ${userInstruction}.
    //     Write this document as if you were someone with a great idea, demonstrating your own strengths and capabilities. 
    //     Write it so that everyone who reads it can recognize that your idea is realistic, relevant, and grounded in contemporary trends.
    //     Do not use unnecessary content such as "Okay" or "let's start".
    //     `
    // }

    buildDocContentIstruction(userInstruction: string) {
        return `
        ${userInstruction}.
        - Summarizes the business idea from the provided summary and discussions.
        - Uses a clear, professional tone tailored to the audience (e.g., investors for pitch decks, customers for marketing strategies).
        - Follows the requested format (e.g., markdown with headings, bullet points, or tables).
        - Incorporates charts (e.g., markdown tables or Chart.js pseudo-code) if specified.
        - Highlights key insights (problem, solution, market fit) to drive startup success.
        - Avoids fluff, jargon, or repetitive phrases.
        - Ensures readability with concise language and logical structure.
        In content, Do not use unnecessary content such as "Okay" or "let's start".
        In title, Write a simple, clear title that captures the core content of your document. Use only 1 to 3 words. No need for style, just output the spelling. Write a unique and special title for the document, not a comprehensive one.
        Write title based on the ${userInstruction} and summary. Please write title so that the *${userInstruction}*'s content is reflected in the writing.

        JSON Schema:
            {
            "title": <string>,
            "content": <string>
            }

        **Example Output:**
            {
            "title": "......",
            "content": "......"
            }`;
    }


    buildDocTypeInstruction(convertedChatHistory: string, userInstruction: string) {
        return `
        this is the chat history: ${convertedChatHistory};
        this is the user instruction: ${userInstruction}
        from here extract the type of document you need to generate,
        like whitepaper, pitchdeck, marketing strategy, etc.
        return only type.

        eg1: whitepaper
        eg2: pitchdeck
        `
    }

    buildUpdateSummaryInstructionForRag() {
        return `
        Create a more realistic and comprehensive summary based on this summary and chat messages.
        No other content is needed, just show the summary content.
        `
    }

    buildWorkSpaceName() {
        return `
        Summarize the following idea into one meaningful word. Provide the word alone, 
        without any additional text or explanation, and make sure it doesn't overlap with the following word.
        No need for style, just output the spelling.
        `
    }

    buildUpdateSummaryContentForRag(summary: string, chatHistory: any) {
        return `
        This is the current summary:
        ${summary}.
        This is a discussion chat log for this project.
        ${chatHistory.map((item: any) => `${item.role}: ${item.content}`).join('\n')}
        `
    }

    buildUpdateDocContent(workSpace: any, chatHistories: any, content: string) {
        return `
        this is summary about this business:
        ${workSpace.summary}.
        this is a dicussion chat log for this business:
        ${chatHistories
                .reduce((acc: any[], cur: any[]) => acc.concat(cur), [])
                .map((item: any) => `${item.role}: ${item.content}`)
                .join('\n')}
        this is doc Content at the moment:
        ${content}
        `
    }

    buildUpdateDocInstruction(doctype: string, userInstruction: string) {
        // This is a old prompt of updates to document.: 
        // ${userInstruction}

        // Please update the document with a old prompt discussing the current document content and its updates.
        // update based in current document content. A detailed and thorough update is required.
        // Do not use unnecessary content such as "Okay" or "let's start".

        //  Apply the content about "${userInstruction}" to the old doc content(${doctype}).
        //  Do not use unnecessary content such as "Okay" or "let's start".
        return `
         ${userInstruction}.
        Update doc Content based in the old doc content.
        Write this document as if you were someone with a great idea, demonstrating your own strengths and capabilities. 
        Write it so that everyone who reads it can recognize that your idea is realistic, relevant, and grounded in contemporary trends.
        Do not use unnecessary content such as "Okay" or "let's start".
        `
    }

    calculateFinalScore(review: any) {
        const {
            emotion,
            personalization,
            goal_alignment
        } = review;

        // Calculate final score (0-10 scale)
        // Positive factors: emotion, personalization, reactivity, imperfection, goal_alignment
        // Penalty factors: overcoherence, ai_likelihood
        const positiveScore =
            (0.3 * emotion) +           // emotional expression
            (0.3 * personalization) +     // human-like imperfections
            (0.4 * goal_alignment);     // alignment with game objectives

        const penaltyScore = 0;

        const finalScore = Math.max(0, Math.min(9, positiveScore - (penaltyScore * 0.5)));

        const rate = Math.floor(Math.max(0, Math.min(9, finalScore))); // clamp to 0–9

        return rate;
    }

    parseReviewResult(checkResult: string) {
        const regex = /\{([\s\S]*?)\}/;
        const match = checkResult.match(regex);
        const result = match ? JSON.parse("{" + match[1] + "}") : null;
        return result;
    }

    getCards() {
        return this.cards;
    }
} 