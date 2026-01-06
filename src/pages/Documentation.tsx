import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { FileText, Code, Shield, Network, Zap, BookOpen, Scale } from "lucide-react";
import { useTranslation } from "react-i18next";

export default function Documentation() {
    const { t } = useTranslation();
    return (
        <div className="container mx-auto p-6 space-y-8">
            <div>
                <h1 className="text-3xl font-bold tracking-tight mb-2">{t('documentation.title')}</h1>
                <p className="text-gray-500">
                    {t('documentation.subtitle')}
                </p>
            </div>

            <Tabs defaultValue="user-guide" className="w-full">
                <TabsList className="grid w-full grid-cols-3 lg:w-[600px]">
                    <TabsTrigger value="user-guide" className="flex items-center gap-2">
                        <BookOpen className="h-4 w-4" />
                        {t('documentation.tabs.user_guide')}
                    </TabsTrigger>
                    <TabsTrigger value="api-reference" className="flex items-center gap-2">
                        <Code className="h-4 w-4" />
                        {t('documentation.tabs.api_reference')}
                    </TabsTrigger>
                    <TabsTrigger value="legal" className="flex items-center gap-2">
                        <Scale className="h-4 w-4" />
                        Legal
                    </TabsTrigger>
                </TabsList>

                {/* User Guide Content */}
                <TabsContent value="user-guide" className="mt-6 space-y-6">
                    <div className="prose max-w-none">
                        <ScrollArea className="h-[800px] w-full rounded-md border p-6">
                            <div className="space-y-8">
                                {/* Introduction */}
                                <div>
                                    <h2 className="text-2xl font-bold mb-4">📖 Bienvenido a Negentropy AI</h2>
                                    <p className="text-gray-700">
                                        Negentropy AI es tu plataforma inteligente para <strong>reducir el desperdicio alimentario</strong>,
                                        cumplir con la <strong>Ley 7/2022</strong> española, y <strong>optimizar tu negocio</strong> mediante
                                        predicciones basadas en inteligencia artificial.
                                    </p>
                                </div>

                                {/* Dashboard Module */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            🏠 Dashboard (Panel Principal)
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <h4 className="font-semibold mb-2">¿Qué es?</h4>
                                            <p className="text-sm text-gray-600">
                                                El Dashboard es tu centro de control donde ves un resumen completo de tu negocio en tiempo real.
                                            </p>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-2">KPIs Principales:</h4>
                                            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                <li><strong>💰 Ingresos Totales</strong>: Cuánto has vendido</li>
                                                <li><strong>📦 Productos Activos</strong>: Número de productos en catálogo</li>
                                                <li><strong>📊 Ventas Totales</strong>: Cantidad de transacciones</li>
                                                <li><strong>♻️ Desperdicio Evitado</strong>: Kg de alimentos salvados</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-2">Asistente Aladdin AI 🤖:</h4>
                                            <p className="text-sm text-gray-600">
                                                Chatbot inteligente que responde preguntas sobre tu negocio.
                                                Ejemplos: "¿Qué productos caducan esta semana?", "¿Cuál es mi producto más vendido?"
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Inventory Module */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            📦 Inventory (Inventario)
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <h4 className="font-semibold mb-2">Funciones Principales:</h4>
                                            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                <li><strong>Ver Productos</strong>: Lista completa con búsqueda y filtros</li>
                                                <li><strong>Agregar Producto</strong>: Nombre, categoría, precio, stock, caducidad</li>
                                                <li><strong>Editar Producto</strong>: Actualizar información existente</li>
                                                <li><strong>Acciones Rápidas</strong>: Publicar, Donar, Forecast, Eliminar</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-2">Indicadores Visuales:</h4>
                                            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                <li>🟢 Verde: Stock normal</li>
                                                <li>🟡 Amarillo: Stock bajo (menos de 10 unidades)</li>
                                                <li>🔴 Rojo: Próximo a caducar (menos de 3 días)</li>
                                            </ul>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Forecasting Module */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            📈 Forecasting (Predicción de Demanda)
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <h4 className="font-semibold mb-2">¿Para qué sirve?</h4>
                                            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                <li>Evitar desperdicio: Compra solo lo que necesitas</li>
                                                <li>Optimizar compras: Saber cuánto pedir a proveedores</li>
                                                <li>Planificar promociones: Identifica productos con baja demanda</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-2">Escenarios de Predicción:</h4>
                                            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                <li><strong>📊 Base</strong>: Predicción normal basada en historial</li>
                                                <li><strong>📈 Optimista</strong>: Escenario de alta demanda (temporadas altas)</li>
                                                <li><strong>📉 Crisis</strong>: Escenario de baja demanda (períodos lentos)</li>
                                            </ul>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Donations Module */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            ❤️ Donations (Donaciones)
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <h4 className="font-semibold mb-2">¿Por qué es importante?</h4>
                                            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                <li><strong>Obligatorio por ley</strong>: Negocios deben donar excedentes antes de tirar</li>
                                                <li><strong>Beneficio fiscal</strong>: Deducción de impuestos</li>
                                                <li><strong>Responsabilidad social</strong>: Ayudas a personas necesitadas</li>
                                                <li><strong>Certificados legales</strong>: Prueba de cumplimiento</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-2">Proceso de Donación:</h4>
                                            <ol className="list-decimal pl-5 text-sm text-gray-600 space-y-1">
                                                <li>Click en ❤️ Donar en un producto del inventario</li>
                                                <li>Selecciona cantidad y ONG (Cáritas, FESBAL, Cruz Roja, etc.)</li>
                                                <li>Sistema genera PDF automáticamente</li>
                                                <li>Se descuenta del inventario</li>
                                                <li>Se registra para compliance</li>
                                            </ol>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Compliance Hub */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            <Shield className="h-5 w-5 text-blue-600" />
                                            Compliance Hub (Centro de Cumplimiento)
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <h4 className="font-semibold mb-2">Ley 7/2022 - Obligaciones:</h4>
                                            <ol className="list-decimal pl-5 text-sm text-gray-600 space-y-1">
                                                <li>1º Vender (precio normal o reducido)</li>
                                                <li>2º Donar a ONGs</li>
                                                <li>3º Transformar (compost, alimento animal)</li>
                                                <li>4º NUNCA tirar directamente</li>
                                            </ol>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-2">Funciones:</h4>
                                            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                <li><strong>Dashboard de Cumplimiento</strong>: Tasa de cumplimiento, desperdicio evitado</li>
                                                <li><strong>Perfil de Tienda</strong>: Información del negocio para reportes</li>
                                                <li><strong>Albaranes</strong>: Certificados oficiales de donación</li>
                                                <li><strong>Cobros</strong>: Tracking de valor económico y beneficio fiscal</li>
                                            </ul>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Integrations */}
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="flex items-center gap-2">
                                            🔌 Integrations (Integraciones)
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <h4 className="font-semibold mb-2">Point of Sale Systems (POS):</h4>
                                            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                <li><strong>Internacionales</strong>: Square, Clover, Toast, Lightspeed, Shopify</li>
                                                <li><strong>Españoles</strong>: Glovo (Glop POS), Last.app, Epos Now, Revo XEF</li>
                                                <li><strong>Beneficio</strong>: Inventario y ventas sincronizados automáticamente</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-2">Delivery Platforms:</h4>
                                            <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">
                                                <li><strong>Too Good To Go</strong> ⭐: Vender excedentes a precio reducido (ESENCIAL)</li>
                                                <li><strong>Deliverect</strong>: Hub central para múltiples plataformas de delivery</li>
                                            </ul>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-2">Bancos de Alimentos:</h4>
                                            <p className="text-sm text-gray-600">
                                                Gestiona contactos de ONGs: Cáritas España, FESBAL, Cruz Roja, Banc dels Aliments.
                                                Agrega información de contacto para facilitar donaciones y generar PDFs automáticamente.
                                            </p>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Workflow */}
                                <Card className="bg-blue-50">
                                    <CardHeader>
                                        <CardTitle>🚀 Flujo de Trabajo Recomendado</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div>
                                            <h4 className="font-semibold mb-2">Rutina Diaria (5-10 min):</h4>
                                            <ol className="list-decimal pl-5 text-sm text-gray-600 space-y-1">
                                                <li>Revisa Dashboard (alertas y KPIs)</li>
                                                <li>Actualiza Inventario (nuevos productos, stock)</li>
                                                <li>Identifica productos próximos a caducar</li>
                                                <li>Crea donaciones o publica en Too Good To Go</li>
                                                <li>Consulta Aladdin si tienes dudas</li>
                                            </ol>
                                        </div>
                                        <div>
                                            <h4 className="font-semibold mb-2">Rutina Mensual (30-45 min):</h4>
                                            <ol className="list-decimal pl-5 text-sm text-gray-600 space-y-1">
                                                <li>Genera informes de compliance</li>
                                                <li>Descarga albaranes para contabilidad</li>
                                                <li>Revisa métricas del mes</li>
                                                <li>Ajusta estrategia basado en datos</li>
                                                <li>Backup de certificados de donación</li>
                                            </ol>
                                        </div>
                                    </CardContent>
                                </Card>

                                {/* Tips */}
                                <Card className="bg-green-50">
                                    <CardHeader>
                                        <CardTitle>💡 Consejos y Mejores Prácticas</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <ul className="list-disc pl-5 text-sm text-gray-600 space-y-2">
                                            <li><strong>Para Reducir Desperdicio</strong>: Revisa el dashboard cada mañana y actúa 3 días antes de la caducidad</li>
                                            <li><strong>Para Cumplimiento Legal</strong>: Mantén Perfil de Tienda actualizado y genera albaranes para donaciones grandes</li>
                                            <li><strong>Para Optimizar Ventas</strong>: Conecta tu POS para datos precisos y usa predicciones para planificar compras</li>
                                            <li><strong>Para Ahorrar Tiempo</strong>: Conecta todas las integraciones posibles y usa Aladdin AI para respuestas rápidas</li>
                                        </ul>
                                    </CardContent>
                                </Card>
                            </div>
                        </ScrollArea>
                    </div>
                </TabsContent>

                {/* API Reference Content */}
                <TabsContent value="api-reference" className="mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Edge Functions Reference</CardTitle>
                            <CardDescription>
                                Technical documentation for Negentropy AI's serverless functions.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ScrollArea className="h-[600px] w-full rounded-md border p-4">
                                <div className="space-y-8">

                                    {/* generate-compliance-pdf */}
                                    <div className="space-y-4">
                                        <div className="flex items-baseline justify-between">
                                            <h3 className="text-lg font-bold font-mono text-blue-700">POST /generate-compliance-pdf</h3>
                                            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">Authenticated</span>
                                        </div>
                                        <p className="text-sm text-gray-600">
                                            Generates a PDF compliance report or prevention plan based on tenant data.
                                        </p>
                                        <div className="bg-gray-900 text-gray-100 p-4 rounded-md text-sm font-mono overflow-x-auto">
                                            {`{
  "reportType": "spain_ley1_2025" | "prevention_plan_spain" | "australia_epa",
  "tenantId": "uuid",
  "startDate": "YYYY-MM-DD",
  "endDate": "YYYY-MM-DD",
  "businessName": "string"
}`}
                                        </div>
                                    </div>

                                    <hr />

                                    {/* generate-sales-predictions */}
                                    <div className="space-y-4">
                                        <div className="flex items-baseline justify-between">
                                            <h3 className="text-lg font-bold font-mono text-gray-500">POST /generate-sales-predictions (Deprecated/Mock)</h3>
                                            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">Authenticated</span>
                                        </div>
                                        <p className="text-sm text-gray-600">
                                            Triggers AI forecasting engine. Can run in "simulation mode" for scenarios without persisting data.
                                        </p>
                                        <div className="bg-gray-900 text-gray-100 p-4 rounded-md text-sm font-mono overflow-x-auto">
                                            {`{
  "tenantId": "uuid",
  "weeksToPredict": 4, // default
  "scenario": "base" | "optimistic" | "crisis"
}`}
                                        </div>
                                    </div>

                                    <hr />

                                    {/* aladdin-ai */}
                                    <div className="space-y-4">
                                        <div className="flex items-baseline justify-between">
                                            <h3 className="text-lg font-bold font-mono text-blue-700">POST /negentropy-ai</h3>
                                            <span className="bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded">Public</span>
                                        </div>
                                        <p className="text-sm text-gray-600">
                                            Chat interface endpoint. Accepts natural language and returns AI response with context awareness.
                                        </p>
                                    </div>


                                </div>
                            </ScrollArea>
                        </CardContent>
                    </Card>
                </TabsContent>
                {/* Legal Documents Content */}
                <TabsContent value="legal" className="mt-6 space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Política de Privacidad (RGPD)</CardTitle>
                            <CardDescription>
                                Cumplimiento con el Reglamento General de Protección de Datos (UE 2016/679).
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm text-gray-700">
                            <p><strong>1. Responsable del Tratamiento:</strong> Negentropy AI, S.L.</p>
                            <p><strong>2. Finalidad:</strong> Gestión de la plataforma de optimización de inventario y donaciones.</p>
                            <p><strong>3. Legitimación:</strong> Ejecución de contrato y cumplimiento de obligaciones legales (Ley 1/2025).</p>
                            <p><strong>4. Destinatarios:</strong> No se cederán datos a terceros, salvo obligación legal o a entidades benéficas (Fesbal) bajo instrucción del usuario.</p>
                            <p><strong>5. Derechos:</strong> Acceder, rectificar y suprimir los datos, así como otros derechos, enviando un correo a privacy@negentropy.ai.</p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Términos de Servicio</CardTitle>
                            <CardDescription>Condiciones de uso de la plataforma Negentropy AI.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm text-gray-700">
                            <p>
                                El uso de esta plataforma implica la aceptación de que las predicciones de IA son herramientas de soporte a la decisión y no garantías de resultados futuros.
                                El usuario es responsable de la veracidad de los datos de inventario introducidos.
                            </p>
                            <ul className="list-disc pl-5 space-y-1">
                                <li>Licencia de uso no exclusiva e intransferible.</li>
                                <li>SLA garantizado del 99.5% para clientes Enterprise.</li>
                                <li>Propiedad de los datos: El cliente conserva total propiedad sobre sus datos comerciales.</li>
                            </ul>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle>Contrato SaaS Estándar</CardTitle>
                            <CardDescription>Acuerdo marco de prestación de servicios en la nube.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ScrollArea className="h-[200px] w-full rounded-md border p-4 bg-gray-50 text-xs font-mono text-gray-600">
                                <p className="mb-2"><strong>CLÁUSULA PRIMERA: OBJETO</strong></p>
                                <p className="mb-4">Por el presente contrato, el PROVEEDOR presta al CLIENTE el servicio de software "Negentropy AI" en modalidad SaaS...</p>

                                <p className="mb-2"><strong>CLÁUSULA SEGUNDA: DURACIÓN</strong></p>
                                <p className="mb-4">El contrato tendrá una duración inicial de 12 meses, prorrogables automáticamente...</p>

                                <p className="mb-2"><strong>CLÁUSULA TERCERA: CONFIDENCIALIDAD</strong></p>
                                <p className="mb-4">Ambas partes se obligan a guardar estricta confidencialidad sobre la información técnica y comercial...</p>

                                <p className="mb-2"><strong>CLÁUSULA CUARTA: RESPONSABILIDAD</strong></p>
                                <p className="mb-4">La responsabilidad acumulada del PROVEEDOR no excederá el importe de las cuotas abonadas en los últimos 12 meses...</p>
                            </ScrollArea>
                            <div className="mt-4 flex justify-end">
                                <a href="#" className="text-blue-600 hover:underline text-sm flex items-center gap-1">
                                    <FileText className="w-4 h-4" /> Descargar PDF completo
                                </a>
                            </div>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
