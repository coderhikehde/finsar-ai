FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /workspace
COPY pom.xml .
RUN mvn -B -ntp -q -DskipTests dependency:go-offline
COPY src ./src
RUN mvn -B -ntp -q -DskipTests package

FROM eclipse-temurin:21-jre
WORKDIR /app
RUN useradd --system --uid 10001 finsar
COPY --from=build /workspace/target/*.jar app.jar
USER finsar
EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
