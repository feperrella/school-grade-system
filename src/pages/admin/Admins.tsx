import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, User, Save, X } from 'lucide-react';
import { adminService } from '../../services/supabase';
import type { Admin } from '../../types';

export function Admins() {
  const [currentAdmin, setCurrentAdmin] = useState<Admin | null>(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    display_name: ''
  });

  useEffect(() => {
    loadCurrentAdmin();
  }, []);

  const loadCurrentAdmin = async () => {
    try {
      const data = await adminService.getCurrentProfile();
      setCurrentAdmin(data);
    } catch (error) {
      console.error('Error loading admin profile:', error);
      alert('Erro ao carregar perfil do administrador: ' + (error as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await adminService.updateProfile(formData.display_name);
      setShowModal(false);
      setFormData({ display_name: '' });
      loadCurrentAdmin();
    } catch (error) {
      console.error('Error updating admin profile:', error);
      alert('Erro ao atualizar perfil: ' + (error as Error).message);
    }
  };

  const handleEditProfile = () => {
    if (currentAdmin) {
      setFormData({
        display_name: currentAdmin.display_name || ''
      });
      setShowModal(true);
    }
  };

  const resetForm = () => {
    setFormData({ display_name: '' });
  };

  const getDisplayName = (admin: Admin) => {
    return admin.display_name || admin.email;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Perfil do Administrador</h1>
          <p className="mt-2 text-gray-600">
            Gerencie suas informações de perfil e nome de exibição.
          </p>
        </div>

        {currentAdmin && (
          <div className="bg-white rounded-lg shadow-md">
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center">
                  <div className="h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center">
                    <User className="h-8 w-8 text-blue-600" />
                  </div>
                  <div className="ml-4">
                    <h2 className="text-xl font-semibold text-gray-900">
                      {getDisplayName(currentAdmin)}
                    </h2>
                    <p className="text-gray-500">{currentAdmin.email}</p>
                    <p className="text-sm text-gray-400">
                      Criado em: {currentAdmin.created_at ? new Date(currentAdmin.created_at).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleEditProfile}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
                >
                  <Edit className="h-4 w-4" />
                  <span>Editar Perfil</span>
                </button>
              </div>

              <div className="border-t pt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-2">Nome de Exibição</h3>
                    <p className="text-gray-900">
                      {currentAdmin.display_name || <span className="italic text-gray-500">Não definido</span>}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-gray-700 mb-2">Email</h3>
                    <p className="text-gray-900">{currentAdmin.email}</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-yellow-50 rounded-lg">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">
                      Nota sobre Gerenciamento de Administradores
                    </h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      <p>
                        Para criar novos administradores ou gerenciar outros usuários admin, 
                        utilize o painel do Supabase ou implemente uma API backend com permissões de service role.
                      </p>
                      <p className="mt-1">
                        Esta interface permite apenas editar o nome de exibição do seu próprio perfil.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-md">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold text-gray-900">
                  Editar Nome de Exibição
                </h2>
                <button
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="h-6 w-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nome de Exibição
                  </label>
                  <input
                    type="text"
                    value={formData.display_name}
                    onChange={(e) => setFormData({ ...formData, display_name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: João Silva"
                  />
                  <p className="mt-1 text-xs text-gray-600">
                    Nome que será exibido na interface ao invés do email. Deixe em branco para usar o email.
                  </p>
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      resetForm();
                    }}
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center space-x-2"
                  >
                    <Save className="h-4 w-4" />
                    <span>Salvar</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}