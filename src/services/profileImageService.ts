
import { storage } from "@/lib/firebase";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { v4 as uuidv4 } from "uuid";
import { toast } from "@/components/ui/use-toast";

export const profileImageService = {
  // Comprimir imagen antes de subir
  async compressImage(file: File, maxWidth: number = 800, quality: number = 0.8): Promise<File> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;

          // Redimensionar manteniendo aspecto
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);

          // Convertir a blob con compresión
          canvas.toBlob(
            (blob) => {
              if (blob) {
                const compressedFile = new File([blob], file.name, {
                  type: 'image/jpeg',
                  lastModified: Date.now(),
                });
                resolve(compressedFile);
              } else {
                reject(new Error('Error al comprimir imagen'));
              }
            },
            'image/jpeg',
            quality
          );
        };
        img.onerror = reject;
      };
      reader.onerror = reject;
    });
  },

  // Subir imagen de logo o portada
  async uploadProfileImage(file: File, type: 'logo' | 'cover'): Promise<string | null> {
    try {
      if (!file) return null;

      // Verificar el tipo de archivo
      if (!file.type.startsWith('image/')) {
        toast({
          title: "Error",
          description: "Solo se permiten archivos de imagen",
          variant: "destructive"
        });
        return null;
      }

      // Verificar tamaño máximo (5MB)
      const MAX_SIZE = 5 * 1024 * 1024; // 5MB
      if (file.size > MAX_SIZE) {
        toast({
          title: "Archivo muy grande",
          description: "El tamaño máximo es 5MB. Tu archivo: " + (file.size / 1024 / 1024).toFixed(2) + "MB",
          variant: "destructive"
        });
        return null;
      }

      // Comprimir imagen antes de subir (logos: 500px, covers: 1200px)
      const maxWidth = type === 'logo' ? 500 : 1200;
      const compressedFile = await this.compressImage(file, maxWidth, 0.85);

      console.log(`Original: ${(file.size / 1024).toFixed(0)}KB → Comprimida: ${(compressedFile.size / 1024).toFixed(0)}KB`);

      // Crear un nombre único para el archivo
      const fileExt = 'jpg'; // Siempre JPG después de comprimir
      const fileName = `${type}_${uuidv4()}.${fileExt}`;
      const filePath = `store-profile-images/${type}/${fileName}`;

      const storageRef = ref(storage, filePath);

      // Subir el archivo comprimido
      await uploadBytes(storageRef, compressedFile, {
        cacheControl: '3600',
        contentType: 'image/jpeg'
      });

      // Obtener la URL pública de la imagen
      const publicUrl = await getDownloadURL(storageRef);

      return publicUrl;
    } catch (error) {
      console.error("Error al subir la imagen del perfil:", error);
      toast({
        title: "Error",
        description: "Ocurrió un problema al procesar la imagen",
        variant: "destructive"
      });
      return null;
    }
  }
};
