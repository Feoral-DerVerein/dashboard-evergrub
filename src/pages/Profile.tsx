import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { Camera, MapPin, Clock, Phone, Mail, Facebook, Instagram, Plus, X, Loader2, Save, Building, CreditCard, Globe, Trash2, CheckCircle2, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BottomNav } from "@/components/Dashboard";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { profileImageService } from "@/services/profileImageService";
import { storeProfileService } from "@/services/storeProfileService";
import { StoreProfile, BusinessHour, PaymentDetails } from "@/types/store.types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataInjectionButton } from "@/components/DataInjectionButton";

const dayNamesMap: Record<string, string> = {
  "Monday": "Lunes",
  "Tuesday": "Martes",
  "Wednesday": "Miércoles",
  "Thursday": "Jueves",
  "Friday": "Viernes",
  "Saturday": "Sábado",
  "Sunday": "Domingo",
  "Lunes": "Lunes",
  "Martes": "Martes",
  "Miércoles": "Miércoles",
  "Jueves": "Jueves",
  "Viernes": "Viernes",
  "Sábado": "Sábado",
  "Domingo": "Domingo"
};

interface BusinessHourRowProps {
  day: string;
  open: string;
  close: string;
  onOpenChange: (value: string) => void;
  onCloseChange: (value: string) => void;
}

const BusinessHourRow = ({
  day,
  open,
  close,
  onOpenChange,
  onCloseChange
}: BusinessHourRowProps) => (
  <div className="grid grid-cols-[110px_1fr_auto_1fr] items-center gap-2 mb-3">
    <span className="text-sm text-gray-700 font-medium capitalize">{dayNamesMap[day] || day}</span>
    <div className="relative">
      <Input
        type="time"
        value={open}
        onChange={e => onOpenChange(e.target.value)}
        className="w-full text-center text-sm px-1 border-gray-200 focus:border-blue-500 transition-colors h-9"
      />
    </div>
    <span className="text-gray-400 text-sm font-medium">-</span>
    <div className="relative">
      <Input
        type="time"
        value={close}
        onChange={e => onCloseChange(e.target.value)}
        className="w-full text-center text-sm px-1 border-gray-200 focus:border-blue-500 transition-colors h-9"
      />
    </div>
  </div>
);
const ServiceTag = ({
  name,
  onRemove
}: {
  name: string;
  onRemove: () => void;
}) => <div className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 rounded-full mr-2 mb-2">
    <span className="text-sm text-gray-600">{name}</span>
    <button onClick={onRemove} className="text-gray-400 hover:text-gray-600">
      <X className="h-3 w-3" />
    </button>
  </div>;
const Profile = () => {
  const { t } = useTranslation();
  const {
    user
  } = useAuth();
  const {
    toast
  } = useToast();
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [deleting, setDeleting] = useState<boolean>(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [showAddCategoryDialog, setShowAddCategoryDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showSuccessCard, setShowSuccessCard] = useState(false);
  const [showLogoGallery, setShowLogoGallery] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [activeTab, setActiveTab] = useState<'profile' | 'payment' | 'compliance'>('profile');

  // Preset logos
  const presetLogos = [
    { id: 'cafeteria', name: 'Cafetería', url: '/preset-logos/cafeteria.png' },
    { id: 'panaderia', name: 'Panadería', url: '/preset-logos/panaderia.png' },
    { id: 'pescaderia', name: 'Pescadería', url: '/preset-logos/pescaderia.png' },
    { id: 'restaurante', name: 'Restaurante', url: '/preset-logos/restaurante.png' },
    { id: 'supermercado', name: 'Supermercado', url: '/preset-logos/supermercado.png' },
    { id: 'carniceria', name: 'Carnicería', url: '/preset-logos/carniceria.png' },
  ];

  // Store profile data
  const [profile, setProfile] = useState<StoreProfile>({
    userId: user.uid,
    name: '',
    description: '',
    location: '',
    contactPhone: '',
    contactEmail: '',
    socialFacebook: '',
    socialInstagram: '',
    logoUrl: '',
    coverUrl: '',
    categories: [],
    businessHours: [{
      day: "Lunes",
      open: "09:00",
      close: "18:00"
    }, {
      day: "Martes",
      open: "09:00",
      close: "18:00"
    }, {
      day: "Miércoles",
      open: "09:00",
      close: "18:00"
    }, {
      day: "Jueves",
      open: "09:00",
      close: "18:00"
    }, {
      day: "Viernes",
      open: "09:00",
      close: "18:00"
    }],
    paymentDetails: {
      bankName: "",
      accountNumber: "",
      accountHolder: "",
      routingNumber: "",
      paymentMethod: "bank",
      paypalEmail: "",
      currency: "USD"
    },
    compliance: {
      legalName: "",
      cif: "",
      entityType: "SL",
      fiscalAddress: "",
      city: "",
      country: "España",
      representativeName: "",
      representativeCargo: "Administrador",
      representativeNif: "",
      fiscalRegime: "General",
      valuationMethod: "Valor contable / Coste de adquisición",
      isGratuitous: true,
      defaultCategory: "Alimentación",
      defaultSanitaryState: "Apto para consumo humano",
      defaultUnit: "kg",
      defaultWeight: 0
    }
  });

  // Load profile on start
  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.uid) {
        setLoading(false);
        return;
      }
      try {
        const data = await storeProfileService.getStoreProfile(user.uid);
        if (data) {
          setProfile(data);
        }
      } catch (error) {
        console.error("Error loading profile:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, [user]);

  // Handle changes in profile fields
  const handleInputChange = (field: keyof StoreProfile, value: string) => {
    setProfile({
      ...profile,
      [field]: value
    });
  };

  // Handle changes in payment details
  const handlePaymentInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const {
      name,
      value
    } = e.target;

    // Format account number and routing number to only allow digits
    if (name === "accountNumber" || name === "routingNumber") {
      const formattedValue = value.replace(/\D/g, '');
      setProfile({
        ...profile,
        paymentDetails: {
          ...profile.paymentDetails!,
          [name]: formattedValue
        }
      });
      return;
    }
    setProfile({
      ...profile,
      paymentDetails: {
        ...profile.paymentDetails!,
        [name]: value
      }
    });
  };
  const handlePaymentSelectChange = (name: string, value: string) => {
    setProfile({
      ...profile,
      paymentDetails: {
        ...profile.paymentDetails!,
        [name]: value
      }
    });
  };

  // Handle changes in compliance fields
  const handleComplianceInputChange = (field: string, value: any) => {
    setProfile({
      ...profile,
      compliance: {
        ...profile.compliance!,
        [field]: value
      }
    });
  };

  // Handle changes in business hours
  const handleBusinessHourChange = (index: number, field: keyof BusinessHour, value: string) => {
    const updatedHours = [...profile.businessHours];
    updatedHours[index] = {
      ...updatedHours[index],
      [field]: value
    };
    setProfile({
      ...profile,
      businessHours: updatedHours
    });
  };
  const handleRemoveCategory = (category: string) => {
    setProfile({
      ...profile,
      categories: profile.categories.filter(c => c !== category)
    });
  };
  const handleAddCategory = () => {
    if (newCategory.trim() && !profile.categories.includes(newCategory.trim())) {
      setProfile({
        ...profile,
        categories: [...profile.categories, newCategory.trim()]
      });
      setNewCategory("");
    }
    setShowAddCategoryDialog(false);
  };
  const handleSelectPresetLogo = (logoUrl: string) => {
    setProfile({
      ...profile,
      logoUrl: logoUrl
    });
    setShowLogoGallery(false);
    toast({
      title: "Logo seleccionado",
      description: "Guarda los cambios para aplicar el logo"
    });
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    const file = files[0];
    setUploadingLogo(true);
    try {
      const url = await profileImageService.uploadProfileImage(file, 'logo');
      if (url) {
        setProfile({
          ...profile,
          logoUrl: url
        });
        toast({
          title: "Success",
          description: "Logo updated successfully"
        });
      }
    } catch (error) {
      console.error("Error uploading logo:", error);
      toast({
        title: "Error",
        description: "Could not upload logo",
        variant: "destructive"
      });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSaveProfile = async () => {
    if (!user?.uid) {
      toast({
        title: "Error",
        description: "You must be logged in to save your profile",
        variant: "destructive"
      });
      return;
    }
    setSaving(true);
    try {
      // Save the profile
      const result = await storeProfileService.saveStoreProfile({
        ...profile,
        userId: user.uid
      });
      if (result) {
        // Trigger header logo refresh
        localStorage.setItem('profileUpdated', Date.now().toString());
        window.dispatchEvent(new Event('storage'));

        toast({
          title: "Success",
          description: "Changes saved successfully"
        });

        // Show success card
        setShowSuccessCard(true);

        // Auto hide after 5 seconds
        setTimeout(() => {
          setShowSuccessCard(false);
        }, 5000);
      } else {
        throw new Error("Could not save profile");
      }
    } catch (error) {
      console.error("Error saving profile:", error);
      toast({
        title: "Error",
        description: "Could not save profile",
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };
  const handleDeletePaymentDetails = async () => {
    if (!user?.uid) {
      toast({
        title: "Error",
        description: "You must be logged in to delete payment details",
        variant: "destructive"
      });
      return;
    }
    setDeleting(true);
    try {
      // Make a copy of the profile without the payment details
      const updatedProfile = {
        ...profile,
        userId: user.uid,
        paymentDetails: {
          bankName: "",
          accountNumber: "",
          accountHolder: "",
          routingNumber: "",
          paymentMethod: "bank",
          paypalEmail: "",
          currency: "USD"
        }
      };

      // Save the updated profile
      const result = await storeProfileService.saveStoreProfile(updatedProfile);
      if (result) {
        setProfile(updatedProfile);
        setShowDeleteDialog(false);
        toast({
          title: "Success",
          description: "Payment details removed successfully"
        });
      } else {
        throw new Error("Could not remove payment details");
      }
    } catch (error) {
      console.error("Error removing payment details:", error);
      toast({
        title: "Error",
        description: "Could not remove payment details",
        variant: "destructive"
      });
    } finally {
      setDeleting(false);
    }
  };
  if (loading) {
    return <div className="min-h-screen bg-gray-50 flex items-center justify-center">
      <Loader2 className="w-8 h-8 text-primary animate-spin" />
      <span className="ml-2">Loading profile...</span>
    </div>;
  }
  return <div className="min-h-screen bg-gray-50 pb-20 md:pb-0 md:flex md:items-start md:justify-center md:pt-8">
    <div className="max-w-md md:max-w-6xl mx-auto bg-white min-h-screen md:min-h-0 md:rounded-xl md:shadow-sm md:mb-8 w-full overflow-hidden">
      <header className="px-6 py-4 border-b sticky top-0 bg-white z-10 flex items-center justify-between md:rounded-t-xl">
        <div className="flex items-center">
          <Link to="/dashboard" className="mr-3 text-gray-500 hover:text-gray-700">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <h1 className="text-xl font-semibold">{t('profile.title')}</h1>
        </div>
      </header>

      <div className="flex border-b bg-gray-50/50">
        <button className={`flex-1 py-3 text-center transition-all ${activeTab === 'profile' ? 'bg-white border-b-2 border-blue-600 text-blue-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`} onClick={() => setActiveTab('profile')}>
          {t('profile.tabs.profile')}
        </button>
        <button className={`flex-1 py-3 text-center transition-all ${activeTab === 'payment' ? 'bg-white border-b-2 border-blue-600 text-blue-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`} onClick={() => setActiveTab('payment')}>{t('profile.tabs.payment')}</button>
        <button className={`flex-1 py-3 text-center transition-all ${activeTab === 'compliance' ? 'bg-white border-b-2 border-blue-600 text-blue-600 font-medium' : 'text-gray-500 hover:text-gray-700'}`} onClick={() => setActiveTab('compliance')}>
          {t('profile.tabs.compliance')}
        </button>
      </div>

      {activeTab === 'profile' ? <main className="p-6 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 space-y-6">
            <div className="flex flex-col items-center gap-4 p-6 bg-gray-50 rounded-xl border border-dashed">
              <div className="relative group">
                {profile.logoUrl ? <img src={profile.logoUrl} alt="Logo" className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md" /> : <div className="w-24 h-24 rounded-full bg-blue-100 flex items-center justify-center border-4 border-white shadow-md">
                  <Camera className="w-8 h-8 text-blue-600" />
                </div>}
              </div>
              <div className="text-center space-y-2">
                <h3 className="font-semibold text-gray-900">{profile.name || t('profile.title')}</h3>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full text-xs"
                  onClick={() => setShowLogoGallery(true)}
                >
                  🎨 Elegir logo de negocio
                </Button>
              </div>
            </div>


          </div>

          <div className="md:col-span-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('profile.fields.name')}</label>
                <Input placeholder={t('profile.placeholders.name')} value={profile.name} onChange={e => handleInputChange('name', e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium text-gray-700">{t('profile.fields.location')}</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                  <Input placeholder={t('profile.placeholders.location')} className="pl-10" value={profile.location} onChange={e => handleInputChange('location', e.target.value)} />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-700">{t('profile.fields.description')}</label>
              <Textarea placeholder={t('profile.placeholders.description')} className="h-28" value={profile.description} onChange={e => handleInputChange('description', e.target.value)} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
              <div className="space-y-4">
                <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
                  <Phone className="h-4 w-4 text-blue-600" /> {t('profile.contact_data')}
                </label>
                <div className="space-y-4">
                  <div className="relative">
                    <Phone className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <Input placeholder="Número de teléfono" className="pl-10" value={profile.contactPhone} onChange={e => handleInputChange('contactPhone', e.target.value)} />
                  </div>
                  <div className="relative">
                    <Mail className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                    <Input placeholder="Dirección de correo" className="pl-10" value={profile.contactEmail} onChange={e => handleInputChange('contactEmail', e.target.value)} />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="relative">
                      <Facebook className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                      <Input placeholder="Facebook" className="pl-10" value={profile.socialFacebook} onChange={e => handleInputChange('socialFacebook', e.target.value)} />
                    </div>
                    <div className="relative">
                      <Instagram className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
                      <Input placeholder="Instagram" className="pl-10" value={profile.socialInstagram} onChange={e => handleInputChange('socialInstagram', e.target.value)} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-bold text-gray-800 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-blue-600" /> {t('profile.opening_hours')}
                </label>
                <div className="bg-gray-50/50 p-6 rounded-xl border border-gray-100">
                  <div className="w-full max-w-md">
                    {profile.businessHours.map((hour, index) => <BusinessHourRow key={hour.day} day={hour.day} open={hour.open} close={hour.close} onOpenChange={value => handleBusinessHourChange(index, 'open', value)} onCloseChange={value => handleBusinessHourChange(index, 'close', value)} />)}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4">
              <label className="text-sm font-medium text-gray-700 mb-3 block">{t('profile.fields.services')}</label>
              <div className="flex flex-wrap gap-2">
                {profile.categories.map(category => <ServiceTag key={category} name={category} onRemove={() => handleRemoveCategory(category)} />)}
                <Button variant="outline" size="sm" className="rounded-full border-dashed" onClick={() => setShowAddCategoryDialog(true)}>
                  <Plus className="h-3 w-3 mr-1" /> {t('profile.add_category')}
                </Button>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t flex flex-col md:flex-row justify-end gap-3">
          <DataInjectionButton />
          <Button className="w-full md:w-auto px-10 bg-emerald-600 hover:bg-emerald-700 shadow-sm" onClick={handleSaveProfile} disabled={saving}>
            {saving ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" /> {t('profile.saving')}</> : t('profile.save_btn')}
          </Button>
        </div>
      </main> : activeTab === 'compliance' ? <main className="p-6">
        <div className="space-y-8">
          <div className="bg-blue-50 p-5 rounded-xl border border-blue-100">
            <div className="flex items-start gap-4">
              <CheckCircle2 className="h-6 w-6 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-semibold text-blue-900 mb-1">{t('profile.compliance.title')}</h4>
                <p className="text-xs text-blue-800 leading-relaxed">
                  {t('profile.compliance.desc')}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
            <section className="space-y-6">
              <h3 className="text-sm font-bold flex items-center gap-2 text-gray-800 pb-2 border-b">
                <Building className="h-4 w-4" /> {t('profile.compliance.legal_id')}
              </h3>
              <div className="space-y-4">
                <div>
                  <Label>{t('profile.compliance.legal_name')}</Label>
                  <Input value={profile.compliance?.legalName || ""} onChange={e => handleComplianceInputChange('legalName', e.target.value)} placeholder="Ej: Mi Empresa S.L." className="mt-1" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>{t('profile.compliance.cif')}</Label>
                    <Input value={profile.compliance?.cif || ""} onChange={e => handleComplianceInputChange('cif', e.target.value)} placeholder="B12345678" className="mt-1" />
                  </div>
                  <div>
                    <Label>{t('profile.compliance.entity_type')}</Label>
                    <Select value={profile.compliance?.entityType || "SL"} onValueChange={v => handleComplianceInputChange('entityType', v)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="SL">S.L.</SelectItem>
                        <SelectItem value="SA">S.A.</SelectItem>
                        <SelectItem value="Autonomo">Autónomo</SelectItem>
                        <SelectItem value="Fundacion">Fundación / ONG</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>{t('profile.compliance.fiscal_address')}</Label>
                  <Input value={profile.compliance?.fiscalAddress || ""} onChange={e => handleComplianceInputChange('fiscalAddress', e.target.value)} placeholder="Calle Principal 123" className="mt-1" />
                </div>
              </div>
            </section>

            <div className="space-y-8">
              <section className="space-y-6">
                <h3 className="text-sm font-bold flex items-center gap-2 text-gray-800 pb-2 border-b">
                  <Save className="h-4 w-4" /> {t('profile.compliance.responsible')}
                </h3>
                <div className="space-y-4">
                  <div>
                    <Label>{t('profile.compliance.name')}</Label>
                    <Input value={profile.compliance?.representativeName || ""} onChange={e => handleComplianceInputChange('representativeName', e.target.value)} className="mt-1" />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>{t('profile.compliance.position')}</Label>
                      <Input value={profile.compliance?.representativeCargo || ""} onChange={e => handleComplianceInputChange('representativeCargo', e.target.value)} className="mt-1" />
                    </div>
                    <div>
                      <Label>{t('profile.compliance.nif')}</Label>
                      <Input value={profile.compliance?.representativeNif || ""} onChange={e => handleComplianceInputChange('representativeNif', e.target.value)} className="mt-1" />
                    </div>
                  </div>
                </div>
              </section>

              <section className="space-y-6">
                <h3 className="text-sm font-bold flex items-center gap-2 text-gray-800 pb-2 border-b">
                  <Globe className="h-4 w-4" /> {t('profile.compliance.fiscal_params')}
                </h3>
                <div className="space-y-4">
                  <div>
                    <Label>{t('profile.compliance.valuation_method')}</Label>
                    <Select value={profile.compliance?.valuationMethod || ""} onValueChange={v => handleComplianceInputChange('valuationMethod', v)}>
                      <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Valor contable / Coste de adquisición">Valor contable / Coste de adquisición</SelectItem>
                        <SelectItem value="Precio de mercado (excedentes)">Precio de mercado (excedentes)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>{t('profile.compliance.fiscal_regime')}</Label>
                    <Input value={profile.compliance?.fiscalRegime || ""} onChange={e => handleComplianceInputChange('fiscalRegime', e.target.value)} placeholder="Ley 49/2002" className="mt-1" />
                  </div>
                </div>
              </section>
            </div>
          </div>

          <div className="pt-8 border-t flex flex-col items-center">
            <Button className="w-full md:w-auto px-12 bg-emerald-600 hover:bg-emerald-700" onClick={handleSaveProfile} disabled={saving}>
              {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
              {t('profile.compliance.save_btn')}
            </Button>

            {showSuccessCard && (
              <div className="mt-4 bg-green-50 border border-green-200 rounded-lg p-4 flex items-center animate-in fade-in slide-in-from-bottom-2">
                <CheckCircle2 className="h-5 w-5 text-green-500 mr-3" />
                <p className="text-sm text-green-800">{t('profile.compliance.success')}</p>
              </div>
            )}
          </div>
        </div>
      </main> : <main className="p-6">
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <h3 className="text-sm font-bold flex items-center gap-2 text-gray-800 pb-2 border-b">
                <CreditCard className="h-4 w-4" /> {t('profile.payment.method_title')}
              </h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="paymentMethod">{t('profile.payment.method_label')}</Label>
                  <Select value={profile.paymentDetails?.paymentMethod || 'bank'} onValueChange={value => handlePaymentSelectChange("paymentMethod", value)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder={t('profile.payment.select_placeholder')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank">Cuenta Bancaria</SelectItem>
                      <SelectItem value="paypal">PayPal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="currency">{t('profile.payment.currency')}</Label>
                  <Select value={profile.paymentDetails?.currency || 'USD'} onValueChange={value => handlePaymentSelectChange("currency", value)}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Selecciona la moneda" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD - Dólar Estadounidense</SelectItem>
                      <SelectItem value="EUR">EUR - Euro</SelectItem>
                      <SelectItem value="MXN">MXN - Peso Mexicano</SelectItem>
                      <SelectItem value="AUD">AUD - Dólar Australiano</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-sm font-bold flex items-center gap-2 text-gray-800 pb-2 border-b">
                <Building className="h-4 w-4" /> {t('profile.payment.account_details')}
              </h3>
              {profile.paymentDetails?.paymentMethod === "bank" ? (
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="bankName">{t('profile.payment.bank_name')}</Label>
                    <div className="relative mt-1">
                      <Select value={profile.paymentDetails.bankName || ''} onValueChange={value => handlePaymentSelectChange("bankName", value)}>
                        <SelectTrigger className="pl-10">
                          <SelectValue placeholder="Selecciona tu banco" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ANZ">ANZ Bank</SelectItem>
                          <SelectItem value="Commonwealth">Commonwealth Bank</SelectItem>
                          <SelectItem value="Westpac">Westpac</SelectItem>
                          <SelectItem value="NAB">National Australia Bank</SelectItem>
                          <SelectItem value="Bendigo">Bendigo Bank</SelectItem>
                          <SelectItem value="Other">Otro Banco</SelectItem>
                        </SelectContent>
                      </Select>
                      <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="accountHolder">{t('profile.payment.account_holder')}</Label>
                    <Input id="accountHolder" name="accountHolder" placeholder="Juan Pérez" value={profile.paymentDetails.accountHolder || ''} onChange={handlePaymentInputChange} className="mt-1" />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="accountNumber">{t('profile.payment.account_number')}</Label>
                      <div className="relative mt-1">
                        <Input id="accountNumber" name="accountNumber" placeholder="123456789" value={profile.paymentDetails.accountNumber || ''} onChange={handlePaymentInputChange} className="pl-10" />
                        <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="routingNumber">{t('profile.payment.routing')}</Label>
                      <Input id="routingNumber" name="routingNumber" placeholder="123456" value={profile.paymentDetails.routingNumber || ''} onChange={handlePaymentInputChange} className="mt-1" />
                    </div>
                  </div>
                </div>
              ) : profile.paymentDetails?.paymentMethod === "paypal" ? (
                <div>
                  <Label htmlFor="paypalEmail">{t('profile.payment.paypal_email')}</Label>
                  <div className="relative mt-1">
                    <Input id="paypalEmail" name="paypalEmail" placeholder="tu-email@ejemplo.com" value={profile.paymentDetails.paypalEmail || ''} onChange={handlePaymentInputChange} className="pl-10" />
                    <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-5 w-5" />
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center p-8 bg-gray-50 rounded-xl border border-dashed text-gray-400 text-sm">
                  {t('profile.payment.select_placeholder')}
                </div>
              )}
            </div>
          </div>

          <div className="pt-8 border-t flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex-1 max-w-lg">
              <p className="text-xs text-gray-500 leading-relaxed">
                {t('profile.payment.helper_text')}
              </p>
            </div>
            <div className="flex gap-4 w-full md:w-auto">
              <Button className="flex-1 md:w-48 bg-red-50 text-red-600 hover:bg-red-100 border-red-200" variant="outline" onClick={() => setShowDeleteDialog(true)} disabled={deleting || !profile.paymentDetails?.bankName && !profile.paymentDetails?.paypalEmail}>
                {deleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
                {t('profile.payment.delete_btn')}
              </Button>
              <Button onClick={handleSaveProfile} disabled={saving} className="flex-1 md:w-48 bg-emerald-600 hover:bg-emerald-700">
                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                {t('profile.payment.save_btn')}
              </Button>
            </div>
          </div>

          {showSuccessCard && (
            <div className="flex justify-center">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center animate-in fade-in slide-in-from-bottom-2">
                <CheckCircle2 className="h-5 w-5 text-green-500 mr-3" />
                <p className="text-sm text-green-800">{t('profile.payment.success')}</p>
              </div>
            </div>
          )}
        </div>
      </main>}

      <BottomNav />
    </div>

    {/* Dialog for adding a new category */}
    <Dialog open={showAddCategoryDialog} onOpenChange={setShowAddCategoryDialog}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t('profile.dialog.add_category')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label htmlFor="new-category">{t('profile.dialog.category_name')}</Label>
            <Input id="new-category" placeholder="Ej: Panadería, Lácteos, etc." value={newCategory} onChange={e => setNewCategory(e.target.value)} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setShowAddCategoryDialog(false)}>{t('profile.dialog.cancel')}</Button>
          <Button onClick={handleAddCategory}>{t('profile.dialog.add')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Alert dialog for deleting payment details */}
    <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('profile.dialog.delete_title')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('profile.dialog.delete_desc')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t('profile.dialog.cancel')}</AlertDialogCancel>
          <AlertDialogAction onClick={handleDeletePaymentDetails} className="bg-red-600 hover:bg-red-700 text-white">
            {deleting ? <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {t('profile.payment.delete_btn').replace('Eliminar', 'Eliminando...')}
            </> : <>
              <Trash2 className="w-4 h-4 mr-2" />
              {t('profile.dialog.delete_confirm')}
            </>}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>

    {/* Logo Gallery Dialog */}
    <Dialog open={showLogoGallery} onOpenChange={setShowLogoGallery}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Elige un logo para tu negocio</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-3 gap-4 py-4">
          {presetLogos.map((logo) => (
            <button
              key={logo.id}
              onClick={() => handleSelectPresetLogo(logo.url)}
              className="flex flex-col items-center gap-2 p-4 rounded-lg border-2 border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer"
            >
              <img src={logo.url} alt={logo.name} className="w-16 h-16 rounded-full object-cover" />
              <span className="text-xs font-medium text-gray-700">{logo.name}</span>
            </button>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setShowLogoGallery(false)}>Cancelar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </div>;
};

export default Profile;
