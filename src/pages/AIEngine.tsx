import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AppGenerator } from '@/components/ai-engine/AppGenerator';
import { ConversationHistory } from '@/components/ai-engine/ConversationHistory';
import { AppPreview } from '@/components/ai-engine/AppPreview';
import { GitHubIntegration } from '@/components/ai-engine/GitHubIntegration';
import { Button } from '@/components/ui/button';
import { RefreshCw, Plus } from 'lucide-react';
import { toast } from 'sonner';

export default function AIEngine() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const projectId = searchParams.get('project');

  useEffect(() => {
    loadProjects();
  }, []);

  useEffect(() => {
    if (projects.length > 0 && projectId) {
      const project = projects.find(p => p.id === projectId);
      if (project) {
        setCurrentProject(project);
      }
    } else if (projects.length > 0 && !projectId) {
      // Auto-select the most recent project
      const mostRecent = projects[0];
      setCurrentProject(mostRecent);
      setSearchParams({ project: mostRecent.id });
    }
  }, [projects, projectId, setSearchParams]);

  const loadProjects = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please sign in to access AI Engine');
        return;
      }

      const { data, error } = await supabase
        .from('ai_engine_projects')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_active', true)
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setProjects(data || []);
    } catch (error) {
      console.error('Error loading projects:', error);
      toast.error('Failed to load projects');
    } finally {
      setIsLoading(false);
    }
  };

  const createNewProject = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast.error('Please sign in to create projects');
        return;
      }

      const projectNumber = projects.length + 1;
      const today = new Date().toLocaleDateString('en-US', { 
        month: 'numeric', 
        day: 'numeric', 
        year: 'numeric' 
      });
      
      const { data, error } = await supabase
        .from('ai_engine_projects')
        .insert({
          user_id: user.id,
          title: `Project ${projectNumber} - ${today}`,
          description: 'A new AI-generated application',
          generated_app: null,
          conversation_history: [],
          uploaded_files: []
        })
        .select()
        .single();

      if (error) throw error;

      await loadProjects();
      setCurrentProject(data);
      setSearchParams({ project: data.id });
      toast.success('New project created!');
    } catch (error) {
      console.error('Error creating project:', error);
      toast.error('Failed to create new project');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <RefreshCw className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-white mb-2">
              CoderVibes AI Engine
            </h1>
            <p className="text-white/70">
              Generate full-stack applications with AI
            </p>
          </div>
          
          <div className="flex gap-4">
            <Button 
              onClick={createNewProject}
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              New Project
            </Button>
            <Button 
              onClick={loadProjects} 
              variant="outline"
              className="border-white/20 text-white hover:bg-white/10"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </div>

        {currentProject && (
          <Tabs defaultValue="generator" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4 bg-white/10 backdrop-blur-sm">
              <TabsTrigger value="generator" className="text-white data-[state=active]:bg-white/20">
                Generator
              </TabsTrigger>
              <TabsTrigger value="preview" className="text-white data-[state=active]:bg-white/20">
                Preview
              </TabsTrigger>
              <TabsTrigger value="history" className="text-white data-[state=active]:bg-white/20">
                History
              </TabsTrigger>
              <TabsTrigger value="github" className="text-white data-[state=active]:bg-white/20">
                GitHub
              </TabsTrigger>
            </TabsList>

            <TabsContent value="generator">
              <AppGenerator 
                project={currentProject}
                onProjectUpdate={(updatedProject) => {
                  setCurrentProject(updatedProject);
                  loadProjects();
                }}
              />
            </TabsContent>

            <TabsContent value="preview">
              <AppPreview 
                generatedApp={currentProject.generated_app}
              />
            </TabsContent>

            <TabsContent value="history">
              <ConversationHistory 
                history={currentProject.conversation_history || []}
              />
            </TabsContent>

            <TabsContent value="github">
              <GitHubIntegration 
                generatedApp={currentProject.generated_app}
                onSuccess={() => {
                  toast.success('Successfully deployed to GitHub!');
                }}
              />
            </TabsContent>
          </Tabs>
        )}

        {projects.length === 0 && (
          <div className="text-center py-12">
            <h2 className="text-2xl font-semibold text-white mb-4">
              No projects yet
            </h2>
            <p className="text-white/70 mb-6">
              Create your first AI-generated application project
            </p>
            <Button 
              onClick={createNewProject}
              className="bg-purple-600 hover:bg-purple-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Create First Project
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}