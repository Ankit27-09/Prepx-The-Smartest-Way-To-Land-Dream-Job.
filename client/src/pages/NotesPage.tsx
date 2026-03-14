import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, FileText, Clock, Search, ArrowRight, Loader2, Calendar, Sparkles } from "lucide-react";
import { documentsApi, type DocumentMeta } from "@/lib/documentsApi";

export default function NotesPage() {
    const navigate = useNavigate();
    const [notes, setNotes] = useState<DocumentMeta[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadNotes();
    }, []);

    // Creator Modal State
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newNoteTitle, setNewNoteTitle] = useState("");
    const [isCreating, setIsCreating] = useState(false);

    const handleCreateNote = async () => {
        if (!newNoteTitle.trim()) return;
        setIsCreating(true);
        await new Promise(resolve => setTimeout(resolve, 500));
        const noteSlug = newNoteTitle.trim().replace(/\s+/g, '-');
        navigate(`/notes/${noteSlug}`);
        setIsCreating(false);
        setShowCreateModal(false);
    };

    const loadNotes = async () => {
        try {
            setIsLoading(true);
            const data = await documentsApi.getAll();
            setNotes(data || []);
        } catch (error) {
            console.error("Failed to load notes:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const formatDate = (dateStr: string) => {
        if (!dateStr) return '';
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
        });
    };

    return (
        <div className="relative min-h-screen bg-[#F9F6EE] overflow-y-auto font-outfit text-[#335441]">
            {/* Decorative Background Blobs */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#A9B782] rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"></div>
                <div
                    className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#46704A] rounded-full mix-blend-multiply filter blur-3xl opacity-10 animate-pulse"
                    style={{ animationDelay: "1s" }}
                ></div>
            </div>

            <div className="relative z-10 w-full min-h-screen flex flex-col p-8 max-w-7xl mx-auto">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex flex-col md:flex-row items-start md:items-center justify-between mb-12 gap-6"
                >
                    <div>
                        <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full border border-[#A9B782]/30 mb-4 shadow-sm">
                            <Sparkles className="w-4 h-4 text-[#335441]" />
                            <span className="text-sm font-medium text-[#335441]">Collaborative Workspaces</span>
                        </div>
                        <h1 className="text-5xl font-bold text-[#335441] mb-2">
                            My Notes
                        </h1>
                        <p className="text-[#6B8F60] text-lg">
                            Collaborative workspaces for your thoughts and research.
                        </p>
                    </div>
                </motion.div>

                {/* Content Area */}
                {isLoading ? (
                    <div className="flex-1 flex items-center justify-center py-40">
                        <Loader2 className="w-8 h-8 text-[#46704A] animate-spin" />
                    </div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                    >
                        {/* 1. Existing Notes */}
                        <AnimatePresence mode="popLayout">
                            {notes.map((note, index) => (
                                <motion.div
                                    key={note.name}
                                    layout
                                    initial={{ opacity: 0, scale: 0.9 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 0.9 }}
                                    transition={{ delay: index * 0.05 }}
                                    onClick={() => navigate(`/notes/${note.name}`)}
                                    className="group relative h-full min-h-[300px] bg-white border-2 border-[#E4D7B4] rounded-2xl flex flex-col overflow-hidden cursor-pointer hover:border-[#A9B782] transition-all duration-300 hover:shadow-xl"
                                >
                                    {/* Visual Top Section */}
                                    <div className="flex-1 w-full bg-gradient-to-br from-[#F9F6EE] to-[#EFE7D4] relative flex items-center justify-center overflow-hidden">
                                        <div className="absolute inset-0 bg-gradient-to-br from-[#335441]/5 to-[#6B8F60]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                        <FileText className="w-16 h-16 text-[#A9B782] group-hover:text-[#46704A] transition-colors duration-300" />
                                    </div>

                                    {/* Info Section */}
                                    <div className="p-6 border-t-2 border-[#E4D7B4] bg-white relative z-20">
                                        <h3 className="text-[#335441] font-semibold text-xl line-clamp-1 group-hover:text-[#46704A] transition-colors mb-2">
                                            {note.name}
                                        </h3>

                                        <div className="flex items-center gap-4 text-xs font-medium text-[#A9B782] mt-auto pt-4 border-t border-[#E4D7B4]">
                                            <div className="flex items-center gap-1.5 font-sans">
                                                <Calendar className="w-3.5 h-3.5" />
                                                <span>{formatDate(note.updatedAt)}</span>
                                            </div>
                                            <div className="flex items-center gap-1.5 font-sans ml-auto">
                                                <Clock className="w-3.5 h-3.5" />
                                                <span>Edited recently</span>
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </AnimatePresence>

                        {/* 2. "Start New Note" Card */}
                        <motion.button
                            layout
                            onClick={() => setShowCreateModal(true)}
                            whileHover={{ scale: 1.02 }}
                            whileTap={{ scale: 0.98 }}
                            className="group relative h-full min-h-[300px] bg-white border-2 border-dashed border-[#E4D7B4] hover:border-[#A9B782] rounded-2xl flex flex-col overflow-hidden transition-all duration-300 hover:shadow-xl text-left"
                        >
                            <div className="flex-1 w-full bg-gradient-to-br from-[#F9F6EE] to-[#EFE7D4] relative flex items-center justify-center overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-br from-[#335441]/5 to-[#6B8F60]/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                                <div className="w-16 h-16 rounded-full bg-[#F3F0E6] border-2 border-[#E4D7B4] group-hover:bg-[#335441] group-hover:border-[#335441] flex items-center justify-center transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg">
                                    <Plus className="w-8 h-8 text-[#A9B782] group-hover:text-white transition-colors" />
                                </div>
                            </div>
                            <div className="p-6 border-t-2 border-[#E4D7B4] bg-white relative z-20">
                                <h3 className="text-[#335441] font-semibold text-lg mb-1 group-hover:text-[#46704A] transition-colors">Start New Note</h3>
                                <p className="text-sm text-[#A9B782]">Create an interactive workspace</p>
                            </div>
                        </motion.button>

                        {/* 3. Ghost Slots */}
                        {notes.length === 0 && (
                            <>
                                <div className="h-full min-h-[300px] rounded-2xl border-2 border-[#E4D7B4] bg-[#F9F6EE] opacity-30 flex flex-col overflow-hidden pointer-events-none grayscale">
                                    <div className="flex-1 w-full bg-[#EFE7D4]/50 relative">
                                        <div className="absolute inset-x-12 top-12 bottom-0 bg-white rounded-t-xl opacity-50" />
                                    </div>
                                    <div className="p-6 border-t-2 border-[#E4D7B4] bg-white">
                                        <div className="h-5 w-3/4 bg-[#E4D7B4] rounded mb-3" />
                                        <div className="h-4 w-1/2 bg-[#EFE7D4] rounded" />
                                    </div>
                                </div>
                            </>
                        )}
                    </motion.div>
                )}
                {/* Create Note Modal */}
                <AnimatePresence>
                    {showCreateModal && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-50 flex items-center justify-center bg-[#335441]/40 backdrop-blur-sm p-4"
                            onClick={() => setShowCreateModal(false)}
                        >
                            <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                                onClick={(e) => e.stopPropagation()}
                                className="w-full max-w-lg p-8 rounded-2xl bg-white border-2 border-[#E4D7B4] shadow-2xl overflow-hidden relative"
                            >
                                {/* Decorative Top Line */}
                                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-[#335441] via-[#46704A] to-[#6B8F60]" />

                                <div className="flex flex-col gap-6">
                                    <div>
                                        <h2 className="text-2xl font-bold text-[#335441] tracking-tight uppercase mb-1">CREATE NEW NOTE</h2>
                                        <p className="text-[#A9B782] text-sm font-medium tracking-wide">START A NEW DOCUMENT</p>
                                    </div>

                                    {/* Inputs */}
                                    <div className="space-y-4">
                                        <div>
                                            <label className="text-xs font-bold text-[#6B8F60] uppercase tracking-widest mb-3 block">NOTE TITLE</label>
                                            <input
                                                type="text"
                                                value={newNoteTitle}
                                                onChange={(e) => setNewNoteTitle(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && handleCreateNote()}
                                                placeholder="e.g. Project Alpha Documentation"
                                                className="w-full px-4 py-3 rounded-xl bg-[#F9F6EE] border-2 border-[#E4D7B4] text-[#335441] placeholder:text-[#A9B782] outline-none focus:border-[#46704A] focus:shadow-[0_0_20px_rgba(70,112,74,0.1)] transition-all"
                                                autoFocus
                                            />
                                        </div>

                                        <div className="flex gap-4 pt-4">
                                            <button
                                                onClick={() => setShowCreateModal(false)}
                                                className="px-6 py-4 rounded-xl text-[#6B8F60] font-bold tracking-wide hover:text-[#335441] hover:bg-[#F9F6EE] transition-colors uppercase text-sm"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                onClick={handleCreateNote}
                                                disabled={!newNoteTitle.trim() || isCreating}
                                                className="flex-1 relative overflow-hidden rounded-xl bg-gradient-to-r from-[#335441] to-[#46704A] text-white font-bold tracking-widest uppercase text-sm disabled:opacity-50 disabled:cursor-not-allowed group hover:shadow-lg transition-all duration-300"
                                            >
                                                <div className="relative z-10 flex items-center justify-center gap-2 py-4">
                                                    {isCreating ? (
                                                        <>
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                            <span>INITIALIZING...</span>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <div className="w-3 h-3 rounded-full bg-white animate-pulse shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
                                                            <span>CREATE NOTE</span>
                                                            <ArrowRight className="w-4 h-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all" />
                                                        </>
                                                    )}
                                                </div>
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
}
