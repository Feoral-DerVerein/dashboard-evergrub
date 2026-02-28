import { ChatSplitLayout } from "@/components/layout/ChatSplitLayout";
import { ChatProactiveDashboard } from "@/components/chat/ChatProactiveDashboard";

const Index = () => {
    return (
        <ChatSplitLayout>
            <ChatProactiveDashboard onAction={(action) => console.log('Action triggered:', action)} onSuggestion={(suggestion) => console.log('Suggestion:', suggestion)} />
        </ChatSplitLayout>
    );
};

export default Index;
