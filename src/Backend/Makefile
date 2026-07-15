.PHONY: restore build test test-unit test-integration test-api test-coverage

restore:
	dotnet restore FactoryShield.slnx

build: restore
	dotnet build FactoryShield.slnx --no-restore

test:
	dotnet test FactoryShield.slnx

test-unit:
	dotnet test FactoryShield.slnx --filter "FullyQualifiedName~Unit"

test-integration:
	dotnet test FactoryShield.slnx --filter "FullyQualifiedName~Integration"

test-api:
	dotnet test FactoryShield.slnx --filter "FullyQualifiedName~Api"

test-coverage:
	dotnet test FactoryShield.slnx --collect:"XPlat Code Coverage"
