import { NegentropyChatPanel } from "@/components/ai/NegentropyChatPanel"

const NegentropyAI = () => {
    return (
        <div className="h-screen bg-gray-50 flex flex-col overflow-hidden">
            <div className="flex-1 flex flex-col max-w-6xl mx-auto w-full p-4 h-full">
                <NegentropyChatPanel />
            </div>
        </div>
    )
}

export default NegentropyAI
