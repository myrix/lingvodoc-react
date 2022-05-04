import { chooseTranslation as T } from "api/i18n";
import { compositeIdToString as id2str } from "utils/compositeId";
import smoothScroll from "utils/smoothscroll";

const classNames = {
  langHighlighted: "highlighted",
  scrollContainer: "pusher",
  mainHeader: "menu"
};

/*
const sortLangsAlphabetically = (first, second) => {
  const translationFirst = T(first.translations).toLocaleLowerCase();
  const translationSecond = T(second.translations).toLocaleLowerCase();

  if (translationFirst < translationSecond) {
    return -1;
  } else if (translationFirst > translationSecond) {
    return 1;
  }

  return 0;
};
*/

const getScrollContainer = () => document.querySelector(`.${classNames.scrollContainer}`);

const getMainHeaderHeight = () => document.querySelector(`.${classNames.mainHeader}`).clientHeight;

const goToLanguage = id => {
  const el = document.getElementById(id);
  const container = getScrollContainer(classNames.scrollContainer);
  const offsetTop = 160;

  smoothScroll(el.offsetTop - offsetTop, 500, null, container);

  el.classList.add(classNames.langHighlighted);

  setTimeout(() => {
    el.classList.remove(classNames.langHighlighted);
  }, 2000);
};

export { /*sortLangsAlphabetically,*/ getScrollContainer, goToLanguage, getMainHeaderHeight };
