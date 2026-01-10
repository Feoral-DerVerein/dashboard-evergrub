
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Mail, Phone, MapPin, Send, MessageSquare } from "lucide-react";
import { toast } from "sonner";
import { BottomNav } from "@/components/Dashboard";

import { supportService } from "@/services/supportService";

const Support = () => {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        name: "",
        email: "",
        subject: "",
        message: ""
    });

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsSubmitting(true);

        try {
            // Send email via EmailJS
            await supportService.sendMessage(formData);

            toast.success("Mensaje enviado correctamente", {
                description: "Hemos recibido tu consulta y te responderemos pronto a tu email."
            });

            // Clear form
            setFormData({ name: "", email: "", subject: "", message: "" });
        } catch (error: any) {
            console.error(error);
            toast.error("Error de configuración (EmailJS)", {
                description: "Abriendo tu cliente de correo como alternativa..."
            });

            // Fallback to mailto
            const emailBody = `
Nombre: ${formData.name}
Email: ${formData.email}

Mensaje:
${formData.message}
            `;
            const mailtoLink = `mailto:hello@negentropylabs.com?subject=${encodeURIComponent(formData.subject)}&body=${encodeURIComponent(emailBody)}`;
            window.location.href = mailtoLink;
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    return (
        <div className="min-h-screen bg-gray-50 pb-20 md:pb-0">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Centro de Soporte</h1>
                    <p className="mt-2 text-gray-600">Estamos aquí para ayudarte. Contáctanos por cualquiera de estos medios.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Contact Info Cards */}
                    <div className="space-y-6 lg:col-span-1">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Phone className="h-5 w-5 text-blue-600" />
                                    Atención Telefónica
                                </CardTitle>
                                <CardDescription>Lunes a Viernes, 9:00 - 18:00</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <p className="text-lg font-semibold text-gray-800">Pronto</p>
                                <p className="text-sm text-gray-500 mt-1">Soporte técnico y comercial</p>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Mail className="h-5 w-5 text-blue-600" />
                                    Correo Electrónico
                                </CardTitle>
                                <CardDescription>Respuesta en menos de 24h</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <p className="text-lg font-semibold text-gray-800">hello@negentropylabs.com</p>
                                <p className="text-sm text-gray-500 mt-1">Para consultas generales</p>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Contact Form */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <MessageSquare className="h-5 w-5 text-blue-600" />
                                Envíanos un mensaje
                            </CardTitle>
                            <CardDescription>
                                Cuéntanos qué necesitas y nuestro equipo te responderá a la brevedad.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="name">Nombre completo</Label>
                                        <Input
                                            id="name"
                                            name="name"
                                            placeholder="Tu nombre"
                                            value={formData.name}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email">Email de contacto</Label>
                                        <Input
                                            id="email"
                                            name="email"
                                            type="email"
                                            placeholder="tu@email.com"
                                            value={formData.email}
                                            onChange={handleChange}
                                            required
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="subject">Asunto</Label>
                                    <Input
                                        id="subject"
                                        name="subject"
                                        placeholder="¿Sobre qué es tu consulta?"
                                        value={formData.subject}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="message">Mensaje</Label>
                                    <Textarea
                                        id="message"
                                        name="message"
                                        placeholder="Describe tu consulta detalladamente..."
                                        className="min-h-[150px]"
                                        value={formData.message}
                                        onChange={handleChange}
                                        required
                                    />
                                </div>

                                <div className="flex justify-end">
                                    <Button type="submit" disabled={isSubmitting} className="w-full md:w-auto">
                                        {isSubmitting ? (
                                            <>Enviando...</>
                                        ) : (
                                            <>
                                                <Send className="mr-2 h-4 w-4" /> Enviar Mensaje
                                            </>
                                        )}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                </div>
            </div>
            <BottomNav />
        </div>
    );
};

export default Support;
