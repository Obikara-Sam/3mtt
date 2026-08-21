const API_BASE_URL = '/api';

window.API = {
  async getStudents() {
    try {
      const response = await fetch(`${API_BASE_URL}/students`);
      if (!response.ok) {
        throw new Error(`Failed to load student data: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error fetching students:', error);
      throw error;
    }
  },

  async createStudent(studentData) {
    try {
      const response = await fetch(`${API_BASE_URL}/students`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(studentData)
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to create record: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error creating student:', error);
      throw error;
    }
  },

  async updateStudent(roll, studentData) {
    try {
      const response = await fetch(`${API_BASE_URL}/students/${encodeURIComponent(roll)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(studentData)
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to update record: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error updating student:', error);
      throw error;
    }
  },

  async deleteStudent(roll) {
    try {
      const response = await fetch(`${API_BASE_URL}/students/${encodeURIComponent(roll)}`, {
        method: 'DELETE'
      });
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to delete record: ${response.statusText}`);
      }
      return await response.json();
    } catch (error) {
      console.error('Error deleting student:', error);
      throw error;
    }
  }
};
