import java.util.Properties

plugins {
    id("com.android.application")
}

// La firma para subir a Google Play está fuera del repositorio. Sin ella se puede compilar igual,
// pero el .aab sale sin firmar. Ver docs/google-play/GUIA.md.
val signing = Properties().apply {
    val f = File(System.getProperty("user.home"), "turbo-chu-chu-claves/firma.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}

// «Invítame a un café» se puede dejar fuera: -Pcafes=no (node tools/firmar.mjs --sin-cafes). Sin él, la app no
// lleva el sistema de pagos de Google ni pide permiso de internet.
val cafes = providers.gradleProperty("cafes").getOrElse("si") != "no"

android {
    namespace = "io.github.joanfernandeze.turbochuchu"
    compileSdk = 36

    defaultConfig {
        applicationId = "io.github.joanfernandeze.turbochuchu"
        minSdk = 24
        targetSdk = 36
        // versionCode sube de uno en uno en cada subida a Google Play.
        versionCode = 2
        versionName = "1.0.1"
    }

    signingConfigs {
        if (signing.containsKey("storeFile")) {
            create("subida") {
                storeFile = file(signing.getProperty("storeFile"))
                storePassword = signing.getProperty("storePassword")
                keyAlias = signing.getProperty("keyAlias")
                keyPassword = signing.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("subida")
        }
    }

    buildFeatures {
        buildConfig = true
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    androidResources {
        localeFilters += listOf("es", "en")
        noCompress += "mp3"
    }

    // El juego va dentro de la app: los mismos archivos que la web, copiados al compilar.
    sourceSets["main"].assets.srcDir(layout.buildDirectory.dir("juego"))
    sourceSets["main"].java.srcDir(if (cafes) "src/cafes/java" else "src/sincafes/java")
}

val copiarJuego = tasks.register<Sync>("copiarJuego") {
    from(rootProject.projectDir.parentFile) {
        include("index.html", "js/**", "voices/**", "fonts/**")
        into("www")
    }
    into(layout.buildDirectory.dir("juego"))
}
tasks.named("preBuild") { dependsOn(copiarJuego) }

dependencies {
    implementation(platform("org.jetbrains.kotlin:kotlin-bom:1.8.22")) // que no se repitan clases de Kotlin
    implementation("androidx.webkit:webkit:1.14.0")
    if (cafes) implementation("com.android.billingclient:billing:9.2.1")
}
