import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Leaf, Heart, Recycle, TrendingUp, Trees, Car, Lamp, Award, Info } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { motion } from 'framer-motion';

interface SustainabilityDashboardProps {
    data: {
        co2Saved: number;
        wasteAvoided: number; // in kg
        donatedKits: number;
        economicValue: number;
        socialImpactLevel: {
            name: string;
            icon: string;
            progress: number;
        };
        equivalencies: {
            trees: number;
            carKm: number;
            lightHours: number;
        };
    };
}

const ChatSustainabilityDashboardCard: React.FC<SustainabilityDashboardProps> = ({ data }) => {
    const { co2Saved, wasteAvoided, donatedKits, economicValue, socialImpactLevel, equivalencies } = data;

    const containerVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: {
            opacity: 1,
            y: 0,
            transition: {
                duration: 0.5,
                staggerChildren: 0.1
            }
        }
    };

    const itemVariants = {
        hidden: { opacity: 0, scale: 0.95 },
        visible: { opacity: 1, scale: 1 }
    };

    const iconVariants = {
        hover: {
            scale: 1.2,
            rotate: [0, -10, 10, -10, 0],
            transition: { duration: 0.5 }
        }
    };

    return (
        <motion.div
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="w-full"
        >
            <Card className="overflow-hidden border-emerald-100 shadow-xl bg-gradient-to-br from-white to-emerald-50/30">
                <CardHeader className="bg-emerald-600 text-white pb-6">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <motion.div
                                whileHover="hover"
                                variants={iconVariants}
                                className="p-2 bg-white/20 rounded-lg backdrop-blur-sm"
                            >
                                <Leaf className="w-6 h-6 text-white" />
                            </motion.div>
                            <div>
                                <CardTitle className="text-xl font-bold">Dashboard de Sostenibilidad</CardTitle>
                                <p className="text-emerald-100 text-xs">Impacto generado este mes</p>
                            </div>
                        </div>
                        <motion.div
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            transition={{ delay: 0.5, type: 'spring' }}
                            className="px-3 py-1 bg-emerald-500 rounded-full text-xs font-bold border border-emerald-400"
                        >
                            LEVEL {socialImpactLevel.name} {socialImpactLevel.icon}
                        </motion.div>
                    </div>
                </CardHeader>

                <CardContent className="p-4 -mt-4">
                    <motion.div
                        variants={itemVariants}
                        className="grid grid-cols-2 gap-3 mb-6"
                    >
                        {/* Main Metrics */}
                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-emerald-50 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                <Leaf className="w-12 h-12 text-emerald-600" />
                            </div>
                            <p className="text-[10px] uppercase tracking-wider font-bold text-emerald-600 mb-1">CO2 Ahorrado</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-slate-800">{co2Saved.toFixed(1)}</span>
                                <span className="text-xs font-bold text-slate-500">kg</span>
                            </div>
                        </div>

                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-blue-50 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                <Recycle className="w-12 h-12 text-blue-600" />
                            </div>
                            <p className="text-[10px] uppercase tracking-wider font-bold text-blue-600 mb-1">Mermas Evitadas</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-slate-800">{wasteAvoided.toFixed(1)}</span>
                                <span className="text-xs font-bold text-slate-500">kg</span>
                            </div>
                        </div>

                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-pink-50 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                <Heart className="w-12 h-12 text-pink-600" />
                            </div>
                            <p className="text-[10px] uppercase tracking-wider font-bold text-pink-600 mb-1">Impacto Social</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-slate-800">{donatedKits}</span>
                                <span className="text-xs font-bold text-slate-500">kits</span>
                            </div>
                        </div>

                        <div className="bg-white p-4 rounded-2xl shadow-sm border border-amber-50 relative overflow-hidden group">
                            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity">
                                < Award className="w-12 h-12 text-amber-600" />
                            </div>
                            <p className="text-[10px] uppercase tracking-wider font-bold text-amber-600 mb-1">Valor Donado</p>
                            <div className="flex items-baseline gap-1">
                                <span className="text-2xl font-black text-slate-800">{economicValue.toFixed(0)}</span>
                                <span className="text-xs font-bold text-slate-500">€</span>
                            </div>
                        </div>
                    </motion.div>

                    {/* Progress to Next Level */}
                    <motion.div variants={itemVariants} className="space-y-2 mb-6 px-1">
                        <div className="flex justify-between items-end">
                            <p className="text-xs font-bold text-slate-700">Progreso de Sostenibilidad</p>
                            <span className="text-[10px] font-medium text-slate-500">Próximo: Eco-Champion 🏆</span>
                        </div>
                        <div className="relative h-3 w-full bg-slate-100 rounded-full overflow-hidden">
                            <motion.div
                                initial={{ width: 0 }}
                                animate={{ width: `${socialImpactLevel.progress}%` }}
                                transition={{ duration: 1, ease: "easeOut" }}
                                className="absolute top-0 left-0 h-full bg-gradient-to-r from-emerald-400 to-emerald-600"
                            />
                        </div>
                    </motion.div>

                    {/* Equivalencies Section */}
                    <motion.div variants={itemVariants} className="bg-emerald-900/5 rounded-2xl p-4 border border-emerald-100/50">
                        <h4 className="text-xs font-bold text-emerald-900 mb-3 flex items-center gap-2">
                            <Info className="w-3 h-3" /> Tu ahorro equivale a:
                        </h4>
                        <div className="grid grid-cols-3 gap-2">
                            <div className="flex flex-col items-center text-center p-2">
                                <motion.div whileHover={{ y: -5 }} className="mb-1 text-emerald-600"><Trees className="w-5 h-5" /></motion.div>
                                <span className="text-sm font-bold text-slate-800">{equivalencies.trees.toFixed(1)}</span>
                                <span className="text-[8px] font-medium text-slate-500 uppercase">Árboles</span>
                            </div>
                            <div className="flex flex-col items-center text-center p-2">
                                <motion.div whileHover={{ y: -5 }} className="mb-1 text-blue-600"><Car className="w-5 h-5" /></motion.div>
                                <span className="text-sm font-bold text-slate-800">{equivalencies.carKm.toFixed(0)}</span>
                                <span className="text-[8px] font-medium text-slate-500 uppercase">km coche</span>
                            </div>
                            <div className="flex flex-col items-center text-center p-2">
                                <motion.div whileHover={{ y: -5 }} className="mb-1 text-amber-500"><Lamp className="w-5 h-5" /></motion.div>
                                <span className="text-sm font-bold text-slate-800">{equivalencies.lightHours.toFixed(0)}</span>
                                <span className="text-[8px] font-medium text-slate-500 uppercase">h de luz</span>
                            </div>
                        </div>
                    </motion.div>
                </CardContent>

                <div className="px-4 pb-4">
                    <p className="text-[9px] text-center text-slate-400 leading-tight">
                        Cálculos basados en la Ley de Prevención de Pérdidas y Desperdicio Alimentario (2025) y factores de emisión Ametller Origen.
                    </p>
                </div>
            </Card>
        </motion.div>
    );
};

export default ChatSustainabilityDashboardCard;
