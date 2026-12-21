DIFFICULTY_LEVELS = ["Easy", "Medium", "Hard"]


def calculate_next_difficulty(score, current_difficulty):
    """
    Decide the next interview question difficulty
    based on the candidate's evaluation score.
    """

    if current_difficulty not in DIFFICULTY_LEVELS:
        current_difficulty = "Easy"

    current_index = DIFFICULTY_LEVELS.index(current_difficulty)

    if score >= 8:
        next_index = min(current_index + 1, 2)

    elif score < 5:
        next_index = max(current_index - 1, 0)

    else:
        next_index = current_index

    return DIFFICULTY_LEVELS[next_index]


def calculate_final_score(scores):
    """
    Calculate average score of all evaluated answers.
    """

    if not scores:
        return 0.0

    return round(sum(scores) / len(scores), 2)
