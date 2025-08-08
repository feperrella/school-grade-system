import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, Search, Calculator, Hash } from 'lucide-react';
import { testsService } from '../../services/supabase';
import type { Test } from '../../types';

export function Tests() {
  const [tests, setTests] = useState<Test[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'number' as 'number' | 'formula',
    max_value: '10.0',
    formula: '',
    description: '',
    display_order: '',
    is_primary_grade: false
  });

  useEffect(() => {
    loadTests();
  }, []);

  const loadTests = async () => {
    try {
      const data = await testsService.getAll();
      setTests(data);
    } catch (error) {
      console.error('Error loading tests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const testData = {
        name: formData.name,
        type: formData.type,
        description: formData.description || undefined,
        display_order: formData.display_order ? parseInt(formData.display_order) : null,
        is_primary_grade: formData.is_primary_grade,
        ...(formData.type === 'number' && { max_value: parseFloat(formData.max_value) }),
        ...(formData.type === 'formula' && { formula: formData.formula })
      };

      if (editingTest) {
        await testsService.update(editingTest.id, testData);
      } else {
        await testsService.create(testData);
      }

      setShowModal(false);
      setEditingTest(null);
      setFormData({ name: '', type: 'number', max_value: '10.0', formula: '', description: '', display_order: '', is_primary_grade: false });
      loadTests();
    } catch (error) {
      console.error('Error saving test:', error);
      alert('Erro ao salvar teste: ' + (error as Error).message);
    }
  };

  const handleEdit = (test: Test) => {
    setEditingTest(test);
    setFormData({
      name: test.name,
      type: test.type,
      max_value: test.max_value?.toString() || '10.0',
      formula: test.formula || '',
      description: test.description || '',
      display_order: test.display_order?.toString() || '',
      is_primary_grade: test.is_primary_grade || false
    });
    setShowModal(true);
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Tem certeza que deseja excluir este teste?')) {
      try {
        await testsService.delete(id);
        loadTests();
      } catch (error) {
        console.error('Error deleting test:', error);
        alert('Erro ao excluir teste. Pode estar sendo usado em avaliações.');
      }
    }
  };

  const filteredTests = tests.filter(test =>
    test.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    test.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Gerenciar Testes</h1>
          <button
            onClick={() => setShowModal(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="h-4 w-4" />
            <span>Novo Teste</span>
          </button>
        </div>

        <div className="bg-white rounded-lg shadow-md">
          <div className="p-6">
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Buscar testes..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nome
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Tipo
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Valor Máximo
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Descrição
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Fórmula
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Painel
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Nota Principal
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Data de Criação
                    </th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredTests.map((test) => (
                    <tr key={test.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <div className={`flex-shrink-0 h-8 w-8 rounded-lg flex items-center justify-center ${
                            test.type === 'formula' ? 'bg-purple-100' : 'bg-blue-100'
                          }`}>
                            {test.type === 'formula' ? (
                              <Calculator className={`h-4 w-4 ${
                                test.type === 'formula' ? 'text-purple-600' : 'text-blue-600'
                              }`} />
                            ) : (
                              <Hash className="h-4 w-4 text-blue-600" />
                            )}
                          </div>
                          <div className="ml-4">
                            <div className="text-sm font-medium text-gray-900">{test.name}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          test.type === 'formula' 
                            ? 'bg-purple-100 text-purple-800' 
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {test.type === 'formula' ? 'Fórmula' : 'Numérico'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {test.type === 'number' && test.max_value ? (
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
                            0 - {test.max_value}
                          </span>
                        ) : (
                          '--'
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                        {test.description || '--'}
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                        {test.type === 'formula' ? (
                          <code className="bg-gray-100 px-2 py-1 rounded text-xs">
                            {test.formula || '--'}
                          </code>
                        ) : (
                          '--'
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {test.display_order !== null && test.display_order !== undefined ? (
                          <span className="bg-green-100 text-green-800 px-2 py-1 rounded text-xs font-medium">
                            Posição {test.display_order}
                          </span>
                        ) : (
                          <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs">
                            Oculto
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {test.is_primary_grade ? (
                          <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded text-xs font-medium">
                            ✓ Principal
                          </span>
                        ) : (
                          <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded text-xs">
                            Detalhe
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {test.created_at ? new Date(test.created_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                        <button
                          onClick={() => handleEdit(test)}
                          className="text-blue-600 hover:text-blue-900 mr-3"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(test.id)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filteredTests.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  Nenhum teste encontrado
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 w-full max-w-lg">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                {editingTest ? 'Editar Teste' : 'Novo Teste'}
              </h2>
              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nome do Teste
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Ex: Prova Final, Quiz 1, etc."
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo do Teste
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <input
                        type="radio"
                        id="number"
                        name="type"
                        value="number"
                        checked={formData.type === 'number'}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value as 'number' | 'formula' })}
                        className="sr-only"
                      />
                      <label
                        htmlFor="number"
                        className={`flex items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                          formData.type === 'number'
                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <Hash className="h-5 w-5 mr-2" />
                        Numérico
                      </label>
                    </div>
                    <div>
                      <input
                        type="radio"
                        id="formula"
                        name="type"
                        value="formula"
                        checked={formData.type === 'formula'}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value as 'number' | 'formula' })}
                        className="sr-only"
                      />
                      <label
                        htmlFor="formula"
                        className={`flex items-center justify-center p-3 border-2 rounded-lg cursor-pointer transition-colors ${
                          formData.type === 'formula'
                            ? 'border-purple-500 bg-purple-50 text-purple-700'
                            : 'border-gray-300 hover:border-gray-400'
                        }`}
                      >
                        <Calculator className="h-5 w-5 mr-2" />
                        Fórmula
                      </label>
                    </div>
                  </div>
                </div>

                {formData.type === 'number' && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Valor Máximo
                    </label>
                    <input
                      type="number"
                      required={formData.type === 'number'}
                      min="0"
                      step="0.1"
                      value={formData.max_value}
                      onChange={(e) => setFormData({ ...formData, max_value: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                      placeholder="Ex: 10.0, 20.0, 100.0"
                    />
                    <p className="mt-1 text-xs text-gray-600">
                      Define o valor máximo que pode ser atribuído a este teste (ex: 10 para escala 0-10)
                    </p>
                  </div>
                )}

                {formData.type === 'formula' && (
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Fórmula
                    </label>
                    <input
                      type="text"
                      required={formData.type === 'formula'}
                      value={formData.formula}
                      onChange={(e) => setFormData({ ...formData, formula: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500 font-mono text-sm"
                      placeholder="Ex: (TE1 + TE2 + TE3 + TE4) / 4"
                    />
                    <p className="mt-1 text-xs text-gray-600">
                      Digite a fórmula usando nomes de outros testes e operadores matemáticos (+, -, *, /, parênteses)
                    </p>
                  </div>
                )}

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Descrição (opcional)
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    rows={3}
                    placeholder="Descreva o propósito ou detalhes do teste..."
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Painel do Estudante
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={formData.display_order}
                    onChange={(e) => setFormData({ ...formData, display_order: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Deixe vazio para ocultar"
                  />
                  <p className="mt-1 text-xs text-gray-600">
                    Deixe vazio para ocultar do dashboard. Digite números (0, 1, 2...) para definir a ordem de exibição.
                  </p>
                </div>

                <div className="mb-6">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="is_primary_grade"
                      checked={formData.is_primary_grade}
                      onChange={(e) => setFormData({ ...formData, is_primary_grade: e.target.checked })}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <label htmlFor="is_primary_grade" className="text-sm font-medium text-gray-700">
                      Nota Principal do Curso
                    </label>
                  </div>
                  <p className="mt-1 text-xs text-gray-600">
                    Marque se esta nota deve contribuir para a média principal do curso mostrada no dashboard.
                  </p>
                </div>

                <div className="flex justify-end space-x-3">
                  <button
                    type="button"
                    onClick={() => {
                      setShowModal(false);
                      setEditingTest(null);
                      setFormData({ name: '', type: 'number', max_value: '10.0', formula: '', description: '', display_order: '', is_primary_grade: false });
                    }}
                    className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    {editingTest ? 'Atualizar' : 'Criar'}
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