plugins {
    id("com.android.application")
}

android {
    namespace = "com.ronweb.template"
    compileSdk = 34

    defaultConfig {
        applicationId = "com.ronweb.template"
        minSdk = 24
        targetSdk = 34
        versionCode = 1
        versionName = "1.0.0"
    }

    signingConfigs {
        create("release") {
            storeFile = file("release.keystore")
            storePassword = "ronweb123"
            keyAlias = "ronwebkey"
            keyPassword = "ronweb123"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = MINIFY_PLACEHOLDER
            isShrinkResources = SHRINK_PLACEHOLDER
            signingConfig = signingConfigs.getByName("release")
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

dependencies {
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.swiperefreshlayout:swiperefreshlayout:1.1.0")
    implementation("androidx.webkit:webkit:1.11.0")
}
