#include "Modules/ModuleManager.h"
#include "HAL/IConsoleManager.h"

void AIGCFStartPieAccept();

class FAIGCFEditorModule : public IModuleInterface
{
    IConsoleObject* Command = nullptr;
    virtual void StartupModule() override
    {
        Command = IConsoleManager::Get().RegisterConsoleCommand(
            TEXT("AIGCFPieAccept"),
            TEXT("Run two-window PIE grid acceptance with separate tickets and exit."),
            FConsoleCommandDelegate::CreateStatic(&AIGCFStartPieAccept));
    }
    virtual void ShutdownModule() override
    {
        if (Command)
        {
            IConsoleManager::Get().UnregisterConsoleObject(Command);
            Command = nullptr;
        }
    }
};

IMPLEMENT_MODULE(FAIGCFEditorModule, AIGCFEditor)
