# Stage 1: Build the application
FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src

# Copy solution and all project files maintaining folder structure
COPY ["SurgeryManagementSystem.slnx", "./"]
COPY ["SurgeryManagementSystem.Api/SurgeryManagementSystem.Api.csproj", "SurgeryManagementSystem.Api/"]
COPY ["SurgeryManagementSystem.Service/SurgeryManagementSystem.Service.csproj", "SurgeryManagementSystem.Service/"]
COPY ["SurgeryManagementSystem.Repository/SurgeryManagementSystem.Repository.csproj", "SurgeryManagementSystem.Repository/"]
COPY ["SurgeryManagementSystem.Core/SurgeryManagementSystem.Core.csproj", "SurgeryManagementSystem.Core/"]

# Restore NuGet packages for the entire solution
RUN dotnet restore "SurgeryManagementSystem.Api/SurgeryManagementSystem.Api.csproj"

# Copy the remaining source code
COPY . .

# Build and publish the API project
WORKDIR "/src/SurgeryManagementSystem.Api"
RUN dotnet publish -c Release -o /app/publish /p:UseAppHost=false

# Stage 2: Runtime image
FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS final
WORKDIR /app
COPY --from=build /app/publish .

EXPOSE 8080
ENTRYPOINT ["dotnet", "SurgeryManagementSystem.Api.dll"]
