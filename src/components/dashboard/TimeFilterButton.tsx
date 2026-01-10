interface TimeFilterButtonProps {
    label: string;
    isActive?: boolean;
    onClick: () => void;
}

export function TimeFilterButton({ label, isActive = false, onClick }: TimeFilterButtonProps) {
    return (
        <button
            className={`px-4 py-1.5 rounded-full text-sm ${isActive ? "bg-blue-500 text-white" : "text-gray-500 hover:bg-gray-100"
                }`}
            onClick={onClick}
        >
            {label}
        </button>
    );
}
