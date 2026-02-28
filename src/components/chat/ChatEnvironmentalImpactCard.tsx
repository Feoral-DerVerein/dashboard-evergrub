
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Leaf, Award, TrendingUp, Trees, Car, Lamp, Beef, Train } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { motion } from 'framer-motion';

interface EnvironmentalImpactProps {
    data: {
        totalSavedCo2: number;
        monthlyIncrease: number;
        equivalencies: {
            trees: number;
            carKm: number;
            ledHours: number;
            beefKg: number;
            trainKm: number;
        };
        topSavings: Array<{
            name: string;
            savedCo2: number;
            category: string;
        }>;
        level: {
            name: string;
            icon: string;
            threshold: number;
        };
    };
}

const ChatEnvironmentalImpactCard: React.FC<EnvironmentalImpactProps> = ({ data }) => {
    const { totalSavedCo2, monthlyIncrease, equivalencies, topSavings, level } = data;

    const nextLevelThreshold = level.name === 'Iniciado' ? 100 : level.name === 'Comprometido' ? 250 : level.name === 'Eco-Champion' ? 500 : 1000;
    const progress = Math.min(100, (totalSavedCo2 / nextLevelThreshold) * 100);

    const containerVariants = {
        hidden: { opacity: 0, y: 15 },
        visible: {
            opacity: 1,
            y: 0,
            transition: { duration: 0.4, staggerChildren: 0.1 }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, x: -10 },
        visible: { opacity: 1, x: 0 }
    };

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
        >
            <Card className="overflow-hidden border-emerald-100 shadow-lg bg-gradient-to-b from-white to-emerald-50/20">
                <CardHeader className="bg-emerald-50/50 pb-4 border-b border-emerald-100/50">
                    <div className="flex items-center justify-between">
                        <CardTitle className="text-lg font-bold text-emerald-900 tracking-tight">Impacto Ambiental</CardTitle>
                        <span className="text-xs font-bold text-emerald-600 uppercase tracking-widest">{level.name}</span>
                    </div>
                </CardHeader>

                <CardContent className="pt-6 space-y-8">
                    {/* Main Stats */}
                    <div className="grid grid-cols-2 gap-4">
                        <motion.div variants={itemVariants} className="p-5 bg-emerald-50/50 rounded-2xl border border-emerald-100/50">
                            <p className="text-[10px] font-bold text-emerald-700 uppercase tracking-widest mb-2">CO2 Ahorrado</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-4xl font-black text-emerald-900">{totalSavedCo2.toFixed(1)}</span>
                                <span className="text-sm font-bold text-emerald-600">kg</span>
                            </div>
                            <div className="flex items-center gap-1 mt-2 text-emerald-600 text-[10px] font-bold">
                                <TrendingUp className="w-3 h-3" />
                                <span>+{monthlyIncrease}%</span>
                            </div>
                        </motion.div>

                        <motion.div variants={itemVariants} className="p-5 bg-slate-50 rounded-2xl border border-slate-100">
                            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Estado</p>
                            <p className="text-lg font-bold text-slate-800 mb-2">{level.name}</p>
                            <div className="space-y-1.5">
                                <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                                    <motion.div
                                        initial={{ width: 0 }}
                                        animate={{ width: `${progress}%` }}
                                        transition={{ duration: 0.8, ease: "easeOut" }}
                                        className="h-full bg-emerald-500"
                                    />
                                </div>
                                <p className="text-[9px] font-bold text-slate-400 text-right uppercase">{Math.round(progress)}%</p>
                            </div>
                        </motion.div>
                    </div>

                    {/* Equivalencies */}
                    <motion.div variants={itemVariants} className="space-y-4">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Ahorro equivalente a:</h4>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="flex flex-col items-center p-3 rounded-xl bg-white border border-slate-100 transition-all hover:border-emerald-200 group">
                                <Trees className="w-5 h-5 text-emerald-600 mb-1.5 transition-transform group-hover:scale-110" />
                                <span className="text-base font-black text-slate-800">{Math.round(equivalencies.trees)}</span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase">Árboles</span>
                            </div>
                            <div className="flex flex-col items-center p-3 rounded-xl bg-white border border-slate-100 transition-all hover:border-blue-200 group">
                                <Car className="w-5 h-5 text-blue-600 mb-1.5 transition-transform group-hover:scale-110" />
                                <span className="text-base font-black text-slate-800">{Math.round(equivalencies.carKm)}</span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase">km</span>
                            </div>
                            <div className="flex flex-col items-center p-3 rounded-xl bg-white border border-slate-100 transition-all hover:border-amber-200 group">
                                <Lamp className="w-5 h-5 text-amber-500 mb-1.5 transition-transform group-hover:scale-110" />
                                <span className="text-base font-black text-slate-800">{Math.round(equivalencies.ledHours)}</span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase">Horas LED</span>
                            </div>
                        </div>
                    </motion.div>
                </CardContent>

                <CardFooter className="bg-emerald-50/30 py-3 border-t border-emerald-100">
                    <p className="text-[11px] text-emerald-700 italic font-medium leading-relaxed">
                        💡 <strong>Recomendación:</strong> Si cambias el 30% de yogures importados por yogures locales, ahorrarías 18 kg CO2/mes adicionales.
                    </p>
                </CardFooter>
            </Card>
        </motion.div>
    );
};

export default ChatEnvironmentalImpactCard;
