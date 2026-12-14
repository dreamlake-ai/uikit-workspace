import { Component, createRef } from "react";

interface Props {
  title?: string;
  label: string;
  className: string;
}

/** Capture focus before React removes or disables an action in this request. */
export class RequestStatus extends Component<
  Props,
  object,
  HTMLElement | null
> {
  private node = createRef<HTMLSpanElement>();

  getSnapshotBeforeUpdate() {
    const status = this.node.current;
    const focused = status?.ownerDocument.activeElement;
    if (
      !(focused instanceof HTMLElement) ||
      !focused.closest("[data-chat-request-action]")
    )
      return null;
    return status?.closest("section") === focused.closest("section")
      ? focused
      : null;
  }

  componentDidUpdate(
    _props: Props,
    _state: object,
    previous: HTMLElement | null,
  ) {
    const status = this.node.current;
    if (
      !status ||
      !previous ||
      (previous.isConnected && !previous.matches(":disabled"))
    )
      return;
    const { activeElement, body } = status.ownerDocument;
    if (activeElement === body || activeElement === previous)
      status.focus({ preventScroll: true });
  }

  render() {
    const { title, label, className } = this.props;
    return (
      <span
        ref={this.node}
        role="status"
        tabIndex={-1}
        aria-label={title ? title + ", " + label : label}
        className={className}
      >
        {label}
      </span>
    );
  }
}
