const chatBox = document.querySelector("#chat-box");
const chatForm = document.querySelector("#chat-form");
const messageInput = document.querySelector("#message-input");
const sendButton = document.querySelector("#send-button");

marked.setOptions({
    breaks: true,
    gfm: true,
});

function scrollToBottom() {
    chatBox.scrollTop = chatBox.scrollHeight;
}

function sanitizeMarkdown(markdownText) {
    const template = document.createElement("template");
    template.innerHTML = marked.parse(markdownText || "");

    template.content
        .querySelectorAll("script, iframe, object, embed")
        .forEach((element) => element.remove());

    template.content.querySelectorAll("*").forEach((element) => {
        [...element.attributes].forEach((attribute) => {
            const name = attribute.name.toLowerCase();
            const value = attribute.value.trim().toLowerCase();

            if (name.startsWith("on") || value.startsWith("javascript:")) {
                element.removeAttribute(attribute.name);
            }
        });
    });

    return template.innerHTML;
}

function createMessageElement(role, content, options = {}) {
    const message = document.createElement("article");
    message.className = `message ${role}-message`;

    if (options.id) {
        message.id = options.id;
    }

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";
    avatar.textContent = role === "user" ? "Вы" : "AI";

    const bubble = document.createElement("div");
    bubble.className = "message-content";

    if (options.isMarkdown) {
        bubble.innerHTML = sanitizeMarkdown(content);
    } else {
        const paragraph = document.createElement("p");
        paragraph.textContent = content;
        bubble.append(paragraph);
    }

    message.append(avatar, bubble);
    return message;
}

function addMessage(role, content, options = {}) {
    const message = createMessageElement(role, content, options);
    chatBox.append(message);
    scrollToBottom();
    return message;
}

function showTypingIndicator() {
    const loader = document.createElement("article");
    loader.id = "typing-indicator";
    loader.className = "message ai-message";
    loader.innerHTML = `
        <div class="message-avatar">AI</div>
        <div class="message-content">
            <div class="typing-indicator">
                <span>Кинокритик думает...</span>
                <span class="typing-dots" aria-hidden="true">
                    <span></span>
                    <span></span>
                    <span></span>
                </span>
            </div>
        </div>
    `;

    chatBox.append(loader);
    scrollToBottom();
}

function hideTypingIndicator() {
    const loader = document.querySelector("#typing-indicator");

    if (loader) {
        loader.remove();
    }
}

function setLoadingState(isLoading) {
    sendButton.disabled = isLoading;
    messageInput.disabled = isLoading;
    sendButton.textContent = isLoading ? "..." : "Send";
}

async function sendMessage(message) {
    const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
        },
        body: JSON.stringify({ message }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Сервер не смог обработать запрос.");
    }

    return data.response || "Пустой ответ от AI.";
}

chatForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message) {
        return;
    }

    addMessage("user", message);
    messageInput.value = "";
    setLoadingState(true);
    showTypingIndicator();

    try {
        const aiResponse = await sendMessage(message);
        hideTypingIndicator();
        addMessage("ai", aiResponse, { isMarkdown: true });
    } catch (error) {
        hideTypingIndicator();
        addMessage(
            "ai",
            `Не получилось получить ответ: ${error.message}`
        );
    } finally {
        setLoadingState(false);
        messageInput.focus();
    }
});
