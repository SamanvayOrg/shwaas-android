import React, {useEffect, useRef} from 'react';
import {BackHandler} from 'react-native';
import {useRouter} from 'expo-router';
import {useAtomValue} from 'jotai';
import {SafeAreaView} from 'react-native-safe-area-context';
import {WebView, WebViewMessageEvent} from 'react-native-webview';
import type {AndroidWebViewProps} from 'react-native-webview/lib/WebViewTypes';
import {languageAtom} from '@/atoms/settings';
import nutritionHtml from '@/components/nutrition/nutritionHtml';

// The package's combined iOS/Android/Windows prop type collapses to "never" under
// this TypeScript version, so the screen uses the Android props, which it runs on.
const PageView = WebView as unknown as React.ComponentType<AndroidWebViewProps & React.RefAttributes<WebView>>;

// The page calls prev() for its own back steps, and posts "exit" when there is
// nothing left to go back to.
const GO_BACK_SCRIPT =
    'if(typeof prev==="function"){prev()}else{window.ReactNativeWebView.postMessage("exit")}true;';

const NutritionScreen = () => {
    const router = useRouter();
    const language = useAtomValue(languageAtom);
    const webViewRef = useRef<WebView>(null);
    // The calculator has English and Hindi text only.
    const pageLanguage = language.startsWith('hi') ? 'hi' : 'en';

    useEffect(() => {
        const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
            webViewRef.current?.injectJavaScript(GO_BACK_SCRIPT);
            return true;
        });
        return () => subscription.remove();
    }, []);

    const onMessage = (event: WebViewMessageEvent) => {
        if (event.nativeEvent.data === 'exit') {
            router.back();
        }
    };

    return (
        <SafeAreaView edges={['top', 'bottom']} style={{flex: 1, backgroundColor: '#fafafa'}}>
            <PageView
                ref={webViewRef}
                originWhitelist={['*']}
                source={{html: nutritionHtml, baseUrl: 'https://shwaas.samanvayfoundation.org'}}
                injectedJavaScriptBeforeContentLoaded={`window.EMBEDDED=true;window.APP_LANG="${pageLanguage}";true;`}
                javaScriptEnabled
                domStorageEnabled
                onMessage={onMessage}
            />
        </SafeAreaView>
    );
};

export default NutritionScreen;
