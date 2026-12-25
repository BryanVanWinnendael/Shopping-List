import ActivityKit
import AlarmKit
import SwiftUI
import WidgetKit

/// Has to be the same as the one in modules/kitchen-timer: the app fills it in.
struct CookingTimerMetadata: AlarmMetadata {
  let recipe: String
  let step: Int
}

@main
struct CookingTimerWidgets: WidgetBundle {
  var body: some Widget {
    CookingTimerActivity()
  }
}

struct CookingTimerActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: AlarmAttributes<CookingTimerMetadata>.self) { context in
      HStack(spacing: 16) {
        StepText(metadata: context.attributes.metadata)
        Spacer(minLength: 0)
        Countdown(state: context.state)
          .font(.system(size: 40, weight: .bold, design: .rounded))
          .foregroundStyle(context.attributes.tintColor)
      }
      .padding(20)
    } dynamicIsland: { context in
      DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          StepText(metadata: context.attributes.metadata)
            .padding(.leading, 8)
        }
        DynamicIslandExpandedRegion(.trailing) {
          Countdown(state: context.state)
            .font(.system(size: 32, weight: .bold, design: .rounded))
            .foregroundStyle(context.attributes.tintColor)
            .padding(.trailing, 8)
        }
      } compactLeading: {
        TimerIcon(color: context.attributes.tintColor)
      } compactTrailing: {
        Countdown(state: context.state)
          .foregroundStyle(context.attributes.tintColor)
          .frame(maxWidth: 56)
      } minimal: {
        TimerIcon(color: context.attributes.tintColor)
      }
      .keylineTint(context.attributes.tintColor)
    }
  }
}

private struct StepText: View {
  let metadata: CookingTimerMetadata?

  var body: some View {
    if let metadata {
      VStack(alignment: .leading, spacing: 2) {
        Text(metadata.recipe)
          .font(.headline)
          .lineLimit(1)
        Text("Step \(metadata.step)")
          .font(.subheadline)
          .foregroundStyle(.secondary)
      }
    }
  }
}

/// Counts down by itself, without the app.
private struct Countdown: View {
  let state: AlarmPresentationState

  var body: some View {
    if case .countdown(let countdown) = state.mode {
      Text(timerInterval: countdown.startDate...countdown.fireDate, countsDown: true)
        .monospacedDigit()
        .multilineTextAlignment(.trailing)
        .lineLimit(1)
        .minimumScaleFactor(0.6)
    } else {
      Image(systemName: "bell.fill")
    }
  }
}

private struct TimerIcon: View {
  let color: Color

  var body: some View {
    Image(systemName: "timer")
      .foregroundStyle(color)
  }
}
