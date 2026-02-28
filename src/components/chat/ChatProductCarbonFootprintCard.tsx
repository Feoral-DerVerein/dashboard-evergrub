
import React from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Footprints, Info, CheckCircle2, AlertCircle, Trees, Car, ArrowRight } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface ProductCarbonFootprintProps {
    data: {
        productName: string;
        currentImpact: {
            totalCo2: number;
            productionCo2: number;
            transportCo2: number;
            savedCo2: number;
            savingsPercentage: number;
        };
        referenceImpact: {
            totalCo2: number;
        };
        equivalencies: {
            trees: number;
            carKm: number;
        };
    };
}

const ChatProductCarbonFootprintCard: React.FC<ProductCarbonFootprintProps> = ({ data }) => {
    const { productName, currentImpact, referenceImpact, equivalencies } = data;

    return (
        <Card className="overflow-hidden border-blue-100 shadow-md max-w-sm">
            <CardHeader className="bg-blue-50/50 pb-2">
                <div className="flex items-center gap-2">
                    <div className="p-1.5 bg-blue-100 rounded-lg text-blue-600">
                        <Footprints className="w-4 h-4" />
                    </div>
                    <CardTitle className="text-base font-bold text-blue-900">Huella de Carbono</CardTitle>
                </div>
            </CardHeader>

            <CardContent className="pt-4 space-y-4">
                <div>
                    <h3 className="text-sm font-bold text-gray-900 mb-1">{productName}</h3>
                    <div className="flex items-center gap-2 mb-4">
                        <div className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[10px] font-extrabold rounded-full uppercase tracking-tighter">
                            Ahorro: {currentImpact.savingsPercentage.toFixed(0)}%
                        </div>
                        {currentImpact.savingsPercentage > 20 && (
                            <div className="flex items-center gap-1 text-emerald-600 text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3" />
                                Opción Sostenible
                            </div>
                        )}
                    </div>

                    {/* Breakdown */}
                    <div className="space-y-3">
                        <div className="flex justify-between items-end">
                            <span className="text-xs font-bold text-gray-500 uppercase">Impacto de este producto</span>
                            <span className="text-lg font-extrabold text-blue-900">{currentImpact.totalCo2.toFixed(2)} <span className="text-xs font-bold text-blue-600">kg CO2</span></span>
                        </div>

                        <div className="space-y-1.5 pt-1 border-t border-gray-100">
                            <div className="flex justify-between text-[10px] font-bold text-gray-600">
                                <span>Producción ({((currentImpact.productionCo2 / currentImpact.totalCo2) * 100).toFixed(0)}%)</span>
                                <span>{currentImpact.productionCo2.toFixed(2)} kg</span>
                            </div>
                            <Progress value={(currentImpact.productionCo2 / currentImpact.totalCo2) * 100} className="h-1 bg-gray-100 text-blue-500 font-bold" />

                            <div className="flex justify-between text-[10px] font-bold text-gray-600">
                                <span>Transporte ({((currentImpact.transportCo2 / currentImpact.totalCo2) * 100).toFixed(0)}%)</span>
                                <span>{currentImpact.transportCo2.toFixed(2)} kg</span>
                            </div>
                            <Progress value={(currentImpact.transportCo2 / currentImpact.totalCo2) * 100} className="h-1 bg-gray-100" />
                        </div>
                    </div>
                </div>

                {/* Comparison */}
                <div className="p-3 bg-gray-50 rounded-xl border border-gray-100 border-dashed">
                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Vs Alternativa Convencional</p>
                    <div className="flex items-center justify-between gap-2">
                        <div className="text-center flex-1">
                            <p className="text-[10px] font-bold text-gray-500">Convencional</p>
                            <p className="text-sm font-bold text-gray-400 font-mono italic">{referenceImpact.totalCo2.toFixed(2)}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-300" />
                        <div className="text-center flex-1">
                            <p className="text-[10px] font-bold text-emerald-600">Local / Eco</p>
                            <p className="text-sm font-bold text-emerald-700 font-mono italic">{currentImpact.totalCo2.toFixed(2)}</p>
                        </div>
                    </div>
                    <div className="mt-2 text-center">
                        <p className="text-xs font-extrabold text-emerald-700">Ahorras {currentImpact.savedCo2.toFixed(2)} kg CO2</p>
                    </div>
                </div>

                {/* Positive Impact */}
                <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-2 p-2 bg-emerald-50 rounded-lg border border-emerald-100">
                        <Trees className="w-4 h-4 text-emerald-600" />
                        <div>
                            <p className="text-[10px] font-bold text-emerald-800">{equivalencies.trees.toFixed(2)}</p>
                            <p className="text-[8px] font-bold text-emerald-600 uppercase">Árboles</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2 p-2 bg-blue-50 rounded-lg border border-blue-100">
                        <Car className="w-4 h-4 text-blue-600" />
                        <div>
                            <p className="text-[10px] font-bold text-blue-800">{equivalencies.carKm.toFixed(1)} km</p>
                            <p className="text-[8px] font-bold text-blue-600 uppercase">Coche</p>
                        </div>
                    </div>
                </div>
            </CardContent>

            <CardFooter className="bg-gray-50/50 py-2 border-t border-gray-100">
                <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-medium">
                    <Info className="w-3 h-3" />
                    <span>Datos estimados basados en origen y certificación.</span>
                </div>
            </CardFooter>
        </Card>
    );
};

export default ChatProductCarbonFootprintCard;
