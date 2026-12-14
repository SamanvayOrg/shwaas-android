import React, {useEffect} from 'react';
import {
    getRecommendation,
    indexOfQuestion,
    nextQuestion,
    previousQuestion,
    questionWithKey,
} from '@/domain/questionModel';
import Question from '../components/questions/Question';
import BaseScreen from '../components/common/BaseScreen';
import {BackHandler, KeyboardAvoidingView} from 'react-native';
import PrevNextNavigator from '../components/PrevNextNavigator';
import Breadcrumb from '../components/Breadcrumb';
import RecommendationType from '../domain/recommendations/recommendationType';
import ageTypes from '../domain/ageTypes';
import {useAtomValue, useSetAtom} from "jotai";
import {
    currentQuestionKeyAtom,
    formAtom,
    goToChosenQuestionAction,
    goToNextQuestionAction,
    goToPreviousQuestionAction,
    setValueAction
} from "@/atoms/form";
import {recommendationsAtom} from '@/atoms/recommendations';
import {useFocusEffect, useNavigation} from "expo-router";
import {useHeaderHeight} from "expo-router/react-navigation";
import {useSafeAreaInsets} from "react-native-safe-area-context";

const Questionnaire = () => {
    useFocusEffect(
        React.useCallback(() => {
            const onBackPress = () => {
                const hasPreviousQuestion = previousQuestion(form, currentQuestionKey);
                if (hasPreviousQuestion) {
                    goToPreviousQuestion();
                }

                return !!hasPreviousQuestion;
            };

            const subscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);

            return () => subscription.remove();
        }, [form, currentQuestionKey]),
    );

    const form = useAtomValue(formAtom);
    const currentQuestionKey = useAtomValue(currentQuestionKeyAtom);
    const goToNextQuestion = useSetAtom(goToNextQuestionAction);
    const setValue = useSetAtom(setValueAction);
    const goToPreviousQuestion = useSetAtom(goToPreviousQuestionAction);
    const goToChosenQuestion = useSetAtom(goToChosenQuestionAction);
    const navigation = useNavigation();
    const setRecommendations = useSetAtom(recommendationsAtom);
    const headerHeight = useHeaderHeight();
    const insets = useSafeAreaInsets();

    const goToNextQuestionIfNecessary = (question, value) => {
        const recommendation = getRecommendation(form, question, value);
        setRecommendations(recommendation);

        if (
            recommendation.type ===
            RecommendationType.AdmitInHospital(ageTypes.ageType(form)) ||
            recommendation.type ===
            RecommendationType.NotUseful(ageTypes.ageType(form))
        ) {
            navigation.navigate('recommendations');
            return;
        }

        if (nextQuestion(form, currentQuestionKey, value)) {
            goToNextQuestion();
        } else {
            navigation.navigate('recommendations');
        }
    };

    const question = questionWithKey(form, currentQuestionKey);
    if (!question) {
        return null;
    }

    useEffect(() => {
        if (question.type.isInformation) {
            setValue({key: question.key, value: question.value(form)});
        }
    }, [currentQuestionKey]);

    const value = form[question.key];

    const onAnswered = (question, value) => {
        setValue({key: question.key, value});
        if (question.type.isBoolean || question.type.isSingleChoice) {
            goToNextQuestionIfNecessary(question, value);
        }
    };

    return (
        // The offset adds the header height, because the view's position is measured below the header.
        // It subtracts the bottom inset, so the navigator's gesture-bar padding goes behind the keyboard.
        <KeyboardAvoidingView
            behavior="padding"
            keyboardVerticalOffset={headerHeight - insets.bottom}
            style={{flex: 1, backgroundColor: '#fafafa'}}>
            <Breadcrumb
                form={form}
                currentIndex={indexOfQuestion(form, question)}
                onQuestionChange={goToChosenQuestion}
            />
            <BaseScreen style={{marginTop: 16}}>
                <Question
                    number={indexOfQuestion(form, question) + 1}
                    question={question}
                    value={value}
                    onAnswered={onAnswered}
                />
            </BaseScreen>
            <PrevNextNavigator
                onPrevious={goToPreviousQuestion}
                onNext={goToNextQuestionIfNecessary}
                firstPage={!previousQuestion(form, currentQuestionKey)}
                lastPage={false}
            />
        </KeyboardAvoidingView>
    );
};

export default Questionnaire;
